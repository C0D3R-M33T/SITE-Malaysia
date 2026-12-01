"""Independent packaging checks: a clean copy builds without the research archive."""
from __future__ import annotations
import hashlib
from html.parser import HTMLParser
import importlib.util
import json
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import threading
import unittest
from functools import partial
from http.server import ThreadingHTTPServer
from urllib.parse import unquote, urljoin, urlsplit
from urllib.request import urlopen, Request
from urllib.error import HTTPError

ROOT=Path(__file__).resolve().parents[1]


class Markup(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=False)
        self.ids=[]; self.assets=[]; self.policy=''; self.data={}; self.current=None
        self.links = []
        self.images = []
    def handle_starttag(self,tag,attrs):
        attrs=dict(attrs)
        if 'id' in attrs:self.ids.append(attrs['id'])
        if tag == 'a' and attrs.get('href'):
            self.links.append(attrs['href'])
        if tag == 'img' and attrs.get('src'):
            self.images.append(attrs['src'])
        if tag=='script' and attrs.get('src'):self.assets.append(attrs['src'])
        if tag=='link' and attrs.get('rel')=='stylesheet':self.assets.append(attrs['href'])
        if tag=='meta' and attrs.get('http-equiv')=='Content-Security-Policy':self.policy=attrs['content']
        if tag=='script' and attrs.get('type')=='application/json':self.current=attrs['id'];self.data[self.current]=''
    def handle_data(self,data):
        if self.current:self.data[self.current]+=data
    def handle_endtag(self,tag):
        if tag=='script':self.current=None


class PublicationTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.temp=tempfile.TemporaryDirectory(prefix='site-independent-build-')
        cls.checkout=Path(cls.temp.name)/'checkout';cls.checkout.mkdir()
        for name in ('src','data','public','tools','docs','design'):
            if (ROOT/name).exists():shutil.copytree(ROOT/name,cls.checkout/name,ignore=shutil.ignore_patterns('__pycache__','*.pyc'))
        (cls.checkout/'qa/design').mkdir(parents=True)
        shutil.copy2(ROOT/'qa/design/browser_review.json',cls.checkout/'qa/design/browser_review.json')
        cls.output=Path(cls.temp.name)/'published'
        cls.command=[sys.executable,'-B',str(cls.checkout/'tools/build.py'),'--output',str(cls.output)]
        cls.result=subprocess.run(cls.command,cwd=cls.checkout,capture_output=True,text=True,timeout=45)
        if cls.result.returncode:raise RuntimeError(cls.result.stdout+cls.result.stderr)
        cls.page=(cls.output/'index.html').read_text()
        cls.markup=Markup();cls.markup.feed(cls.page)
        cls.manifest=json.loads((cls.checkout/'data/frozen-runtime.manifest.json').read_text())
        spec=importlib.util.spec_from_file_location('site_test_public_server',cls.checkout/'tools/serve.py')
        module=importlib.util.module_from_spec(spec);spec.loader.exec_module(module)
        class Quiet(module.PublicHandler):
            def log_message(self,*args):pass
        cls.server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(cls.output)))
        cls.thread=threading.Thread(target=cls.server.serve_forever,daemon=True);cls.thread.start()
        cls.url='http://127.0.0.1:'+str(cls.server.server_port)
    @classmethod
    def tearDownClass(cls):
        cls.server.shutdown();cls.server.server_close();cls.thread.join();cls.temp.cleanup()
    def test_clean_copy_build_succeeds_without_archive_or_dependencies(self):
        self.assertEqual(self.result.returncode,0)
        self.assertFalse((self.checkout/'Datasets').exists())
        self.assertFalse((self.checkout/'outputs').exists())
        self.assertFalse((self.checkout/'.venv').exists())
    def test_exact_frozen_json_bytes_are_retained(self):
        for block in self.manifest['blocks']:
            if block['kind']!='data':continue
            expected=(self.checkout/block['path']).read_bytes()
            ident=block['attributes'].split('id="',1)[1].split('"',1)[0]
            self.assertEqual(self.markup.data[ident].encode(),expected,ident)
    def test_automation_brief_is_bundled_from_the_published_handbook_file(self):
        source = self.checkout / 'public/handbook/files/01-base-project-brief.json'
        self.assertEqual(json.loads(self.markup.data['automation-demo-brief']), json.loads(source.read_text()))
    def test_frozen_scripts_and_styles_are_exact_except_for_explicit_basemap_opt_in(self):
        expected = {block['sha256'] for block in self.manifest['blocks']
                    if block['kind'] in ('script', 'style') and not block['path'].endswith('/explorer.js')}
        actual = {hashlib.sha256((self.output/asset).read_bytes()).hexdigest() for asset in self.markup.assets}
        self.assertTrue(expected.issubset(actual))
        frozen_path = next(block['path'] for block in self.manifest['blocks'] if block['path'].endswith('/explorer.js'))
        frozen = (self.checkout/frozen_path).read_text()
        deployed_asset = next(asset for asset in self.markup.assets if asset.startswith('assets/explorer.') and asset.endswith('.js'))
        deployed = (self.output/deployed_asset).read_text()
        self.assertIn('byId("layer-basemap").checked = false;', deployed)
        self.assertNotIn('if (onlineAllowed) tileLayer.addTo(map);', deployed)
        reverse_opt_in = deployed.replace('byId("layer-basemap").checked = false;',
                                         'byId("layer-basemap").checked = onlineAllowed;')
        self.assertEqual(reverse_opt_in.replace(
            '\n    \n    // Keep required infrastructure attribution',
            '\n    if (onlineAllowed) tileLayer.addTo(map);\n    // Keep required infrastructure attribution',
        ), frozen)
    def test_static_document_has_unique_control_identities(self):
        self.assertEqual(len(self.markup.ids),len(set(self.markup.ids)))
    def test_external_assets_are_allowed_by_output_csp(self):
        self.assertIn("script-src 'self'",self.markup.policy)
        self.assertIn("style-src 'self'",self.markup.policy)
        self.assertIn("form-action 'none'",self.markup.policy)
        self.assertIn("default-src 'none'",self.markup.policy)
    def test_every_script_and_stylesheet_resolves_within_published_tree(self):
        for asset in self.markup.assets:
            self.assertFalse(asset.startswith(('http:','https:','/')))
            self.assertTrue((self.output/asset).is_file(),asset)
    def test_full_workspace_and_public_registry_downloads_exist(self):
        for name in ('examples/fictional_assessment_workspace.json','examples/fictional_due_diligence_workspace.json','facility_registry_v1_1/facility_directory.csv','facility_registry_v1_1/registry_statistics.json'):
            self.assertTrue((self.output/name).is_file(),name)
    def assert_help_links_resolve(self, page):
        prefix = '/SITE-Malaysia/'
        base = 'https://example.invalid' + prefix + page
        markup = Markup()
        markup.feed((self.output / page).read_text(encoding='utf-8'))
        self.assertEqual(len(markup.ids), len(set(markup.ids)))
        links = [href for href in markup.links if not urlsplit(href).scheme]
        for reference in links + markup.images + markup.assets:
            with self.subTest(page=page, reference=reference):
                url = urlsplit(urljoin(base, reference))
                self.assertEqual(url.netloc, 'example.invalid')
                self.assertTrue(url.path.startswith(prefix))
                target = self.output / unquote(url.path[len(prefix):])
                if url.path.endswith('/'):
                    target = target / 'index.html'
                self.assertTrue(target.is_file(), target)
                if target.suffix == '.html' and url.fragment:
                    destination = Markup()
                    destination.feed(target.read_text(encoding='utf-8'))
                    self.assertIn(unquote(url.fragment), destination.ids)
        return markup

    def test_handbook_links_resolve_under_a_project_path(self):
        markup = self.assert_help_links_resolve('handbook/index.html')
        self.assertIn('../index.html', markup.links)
        self.assertIn('files/07-revised-workspace-with-history.json', markup.links)
        self.assertIn('walkthrough/index.html', markup.links)
        self.assertTrue(markup.images)

    def test_current_method_and_screenshot_guide_links_resolve(self):
        methods = self.assert_help_links_resolve('data-and-methods/index.html')
        self.assertTrue({'sources', 'screening', 'flood', 'eatif', 'validation'}.issubset(methods.ids))
        walkthrough = self.assert_help_links_resolve('handbook/walkthrough/index.html')
        self.assertTrue(walkthrough.images)
        self.assertEqual(json.loads((self.output / 'docs/EATIF_RELEASE_STATUS.json').read_text())
                         ['software']['version'], '2.1.2-alpha.1')

    def test_build_does_not_publish_research_inputs_source_code_or_git(self):
        for p in self.output.rglob('*'):
            self.assertFalse(set(p.relative_to(self.output).parts)&{'.git','Datasets','.facility_registry_v1_1_internal','node_modules','.venv'})
            self.assertNotIn(p.suffix.lower(),{'.tif','.tiff','.pbf','.shp','.dbf','.xlsx','.py'})
    def test_each_public_file_fits_ordinary_git_file_limit(self):
        for p in self.output.rglob('*'):
            if p.is_file():self.assertLess(p.stat().st_size,100*1024**2,p.name)
    def test_build_manifest_matches_actual_output_bytes(self):
        m=json.loads((self.output/'build-manifest.json').read_text())
        self.assertFalse(m['scientific_values_recalculated'])
        for a in m['artifacts']:
            raw=(self.output/a['path']).read_bytes();self.assertEqual(len(raw),a['bytes']);self.assertEqual(hashlib.sha256(raw).hexdigest(),a['sha256'])
    def test_public_http_entry_and_download_are_served(self):
        for path in ('/', '/handbook/', '/handbook/files/07-revised-workspace-with-history.json',
                     '/handbook/walkthrough/', '/data-and-methods/', '/examples/fictional-rcea-cases.json',
                     '/examples/fictional_assessment_workspace.json', '/facility_registry_v1_1/facility_directory.csv'):
            with urlopen(self.url+path,timeout=10) as response:
                self.assertEqual(response.status,200);self.assertEqual(response.headers['X-Content-Type-Options'],'nosniff')
    def test_directory_listing_and_nonpublic_sources_are_unavailable(self):
        for path in ('/assets/','/src/product/product.js','/.git/config','/Datasets/SITE_Malaysia_Facility_Registry_v1_0.xlsx'):
            with self.assertRaises(HTTPError) as caught:urlopen(self.url+path,timeout=5)
            self.assertEqual(caught.exception.code,404)
    def test_no_project_submission_endpoint_exists(self):
        with self.assertRaises(HTTPError) as caught:urlopen(Request(self.url+'/',data=b'{"project":"fictional"}',method='POST'),timeout=5)
        self.assertIn(caught.exception.code,(405,501))
    def test_public_symlink_cannot_expose_a_file_outside_publish_tree(self):
        secret=Path(self.temp.name)/'private.txt';secret.write_text('not public')
        link=self.output/'escape.txt';link.symlink_to(secret)
        try:
            with self.assertRaises(HTTPError) as caught:urlopen(self.url+'/escape.txt',timeout=5)
            self.assertEqual(caught.exception.code,404)
        finally:link.unlink()
    def test_custom_existing_build_destination_is_not_destroyed(self):
        marker=self.output/'keep.txt';marker.write_text('keep')
        r=subprocess.run(self.command,cwd=self.checkout,capture_output=True,text=True,timeout=45)
        self.assertNotEqual(r.returncode,0);self.assertEqual(marker.read_text(),'keep')


if __name__=='__main__':unittest.main()
