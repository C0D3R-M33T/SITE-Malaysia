/* Render the screenshot guide from the captions and hashes captured in Chrome. */
const html = value => String(value).replace(/[&<>"']/g, character => ({
  '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
}[character]));

export function renderGuide(receipt) {
  const groups = new Map();
  for (const frame of receipt.frames) {
    if (!groups.has(frame.group)) groups.set(frame.group, []);
    groups.get(frame.group).push(frame);
  }
  const sections = [...groups.entries()].map(([title,frames], index) => {
    const id = 'stage-'+(index+1);
    return {id,title,frames};
  });
  const menu = sections.map(({id,title,frames}) =>
    `<details open><summary><a href="#${id}">${html(title)}</a></summary><ol start="${Number(frames[0].filename.split('-')[0])}">${frames.map(({filename,title}) =>
      `<li><a href="#${html(filename.replace('.png',''))}">${html(title)}</a></li>`).join('')}</ol></details>`).join('');
  const body = sections.map(({id,title,frames}) =>
    `<section class="stage" aria-labelledby="${id}"><h2 id="${id}">${html(title)}</h2>${frames.map(frame=>{
      const slug=frame.filename.replace('.png','');
      const number=Number(slug.split('-')[0]);
      return `<article class="step" id="${html(slug)}" aria-labelledby="title-${html(slug)}">
        <header><p class="ordinal">Step ${number}</p><h3 id="title-${html(slug)}">${html(frame.title)}</h3></header>
        <ol>${frame.steps.map(step=>'<li>'+html(step)+'</li>').join('')}</ol>
        <p class="note">${html(frame.note)}</p>
        <figure><a href="screens/${html(frame.filename)}" aria-label="Open full-size screenshot for step ${number}"><img loading="${number<=2?'eager':'lazy'}" decoding="async" src="screens/${html(frame.filename)}" width="${frame.width}" height="${frame.height}" alt="${html(frame.title)}. Real application screen with the controls described above."></a>
          <figcaption>Select the image for the full-size view.</figcaption></figure></article>`;
    }).join('')}</section>`).join('');
  return `<!doctype html>
<html lang="en-MY">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>S.I.T.E. Malaysia screenshot walkthrough</title>
<style>
:root{color-scheme:light;--ink:#102838;--muted:#435966;--line:#d5e2e7;--accent:#006767;--mint:#eaf5f3;--paper:#f3f8f9;--white:#fff}
*{box-sizing:border-box}html{scroll-margin-top:24px}body{margin:0;color:var(--ink);background:var(--paper);font:1rem/1.6 system-ui,-apple-system,sans-serif}
a{color:var(--accent);text-underline-offset:.2em}a:hover{color:#154448}a:focus-visible,summary:focus-visible{outline:3px solid #3176c3;outline-offset:4px}
.skip{position:absolute;top:-80px;left:12px;z-index:5;background:var(--white);padding:12px}.skip:focus{top:12px}
.top{background:#112b3a;border-bottom:4px solid #167e77;color:#fff;padding:15px 24px}.top nav{max-width:1320px;margin:auto;display:flex;gap:12px 24px;flex-wrap:wrap;align-items:center}.top a{color:#fff}
.intro{max-width:1320px;margin:0 auto;padding:45px 24px 30px;display:grid;grid-template-columns:1.6fr 1fr;gap:32px;align-items:center}
.intro h1{font-size:clamp(2.1rem,5.2vw,4rem);letter-spacing:-.055em;line-height:1.06;margin:0 0 15px}.intro p{max-width:70ch}.lede{font-size:1.19rem;color:var(--muted);margin:0 0 14px}
.start{display:inline-block;background:var(--accent);color:var(--white);border-radius:7px;padding:.6rem .9rem;font-weight:700;text-decoration:none}.start:hover{background:#154448;color:var(--white)}
.materials{border:1px solid var(--line);border-radius:15px;padding:22px;background:var(--white);box-shadow:0 12px 30px #10283808}.materials h2{font-size:1.13rem;margin:0}.materials ul{margin:.55rem 0;padding-left:1.4rem}
.layout{max-width:1320px;margin:auto;display:grid;gap:32px;grid-template-columns:minmax(198px,275px) minmax(0,1fr);padding:0 24px 45px}
aside nav{position:sticky;top:14px;max-height:calc(100dvh - 28px);overflow:auto;padding:16px;border-radius:12px;border:1px solid var(--line);background:var(--white)}
aside h2{font-size:1.14rem;margin:0 0 .45rem}details{border-bottom:1px solid var(--line);padding:.48rem 0}details:last-child{border-bottom:0}summary{cursor:pointer}
aside summary a{font-weight:700}aside ol{font-size:.875rem;margin:.38rem 0;padding-left:1.85rem;color:var(--muted)}aside li{margin:.3rem 0}
main{min-width:0}.stage{margin-bottom:34px}.stage h2{font-size:clamp(1.5rem,3vw,2rem);letter-spacing:-.03em;line-height:1.18;scroll-margin-top:18px;margin:2px 0 18px}
.step{padding:clamp(16px,3vw,27px);margin-bottom:20px;border-radius:16px;border:1px solid var(--line);background:var(--white);scroll-margin-top:20px}
.ordinal{font-weight:700;color:var(--accent);margin:0;font-size:.87rem}.step h3{font-size:clamp(1.22rem,2.5vw,1.62rem);line-height:1.27;margin:.12rem 0 .65rem;letter-spacing:-.02em}.step ol{margin:0 0 .9rem;padding-left:1.5rem;max-width:77ch}.step li+li{margin-top:.32rem}
.note{background:var(--mint);border-left:4px solid #218578;padding:.65rem .85rem;margin:0 0 1.1rem;color:#244b50}
figure{margin:0}figure a{display:block;line-height:0;border:1px solid #c3d5db;border-radius:8px;overflow:hidden;background:#e6eff2}
figure img{width:100%;height:auto;display:block}figure img[width="390"]{width:min(100%,390px);margin:0 auto}
figcaption{font-size:.84rem;color:var(--muted);margin-top:.55rem}.help{border-top:1px solid var(--line);padding-top:22px}.help h2{margin-top:0}.help dl{margin:0}.help dt{font-weight:700;margin-top:12px}.help dd{margin:0;color:var(--muted)}
footer{border-top:1px solid var(--line);background:var(--white);padding:20px 24px}footer p{max-width:1260px;margin:.3rem auto}
@media(max-width:810px){.intro,.layout{grid-template-columns:minmax(0,1fr);gap:18px}.intro{padding-top:30px}.layout,.intro,.top,footer{padding-left:15px;padding-right:15px}aside nav{position:static;max-height:310px}}
@media print{body{background:white}.top,aside,figcaption,.materials,.skip{display:none}.intro,.layout{display:block;padding:0}.intro h1{font-size:24pt}.stage h2{font-size:18pt}.step{break-inside:avoid-page;border:0;padding:0 0 14px;margin:0 0 14px}.step h3{font-size:15pt}figure img{max-height:55vh;object-fit:contain}.note{background:#fff}.help{break-before:page}}
</style>
</head>
<body>
<a class="skip" href="#steps">Skip to the walkthrough steps</a>
<div class="top"><nav aria-label="Guide links">
  <a href="../../index.html"><strong>S.I.T.E. Malaysia workspace</strong></a><a href="../index.html">Beginner handbook</a><a href="../../data-and-methods/index.html">Data &amp; Methods</a>
</nav></div>
<header class="intro">
  <div><h1>Learn S.I.T.E. Malaysia, one screen at a time</h1><p class="lede">A practical screenshot walkthrough for your first data centre investigation. Open the app in another tab and follow the steps with fictional data.</p>
  <p>Finding an interesting area is the start. Your job is to record what you need, what the evidence actually says, and what still needs a person to check.</p>
  <a class="start" href="#01-welcome">Start at Step 1</a></div>
  <div class="materials"><h2>Practice files</h2>
    <ul><li><a href="../../examples/fictional-rcea-cases.json" download>Download the Willow practice RCEA project (JSON)</a></li>
    <li><a href="../../eatif/rcea-worksheet.html">Open the printable RCEA worksheet</a></li></ul>
    <p>Use the app’s fictional examples for exploration. The Willow file is a separate training activity for the RCEA records view.</p>
  </div>
</header>
<div class="layout"><aside><nav aria-label="Walkthrough contents"><h2>Find a step</h2>${menu}</nav></aside>
<main id="steps">${body}
<section class="help" aria-labelledby="help"><h2 id="help">If you get stuck</h2>
<dl><dt>A screen looks empty</dt><dd>Check the active project, the view, and the selected tab. Explore, Compare, Investigate and Reports need a project first.</dd>
<dt>The Willow file is rejected</dt><dd>Import into a fictional project with no saved RCEA records or project framing. Use RCEA project file and manual worksheet for the Willow file. Use Workspace files for an exported workspace.</dd>
<dt>A site or region is missing</dt><dd>Try Johor or Negeri Sembilan for regional screening. A missing source or score is an uncertainty to investigate.</dd>
<dt>Save exact revision refuses a record</dt><dd>Check JSON punctuation, project ownership, and both parts of each linked record ID and revision. The editor shows a reason near the Save button.</dd>
<dt>A map source, provider, or report suggests something is true</dt><dd>Check the claim precisely. A nearby substation does not tell you how much capacity is available. An earlier snapshot records its original basis and cannot override a live blocker.</dd></dl>
</section></main></div>
<footer><p><strong>Captured on local research prototype ${html(receipt.version)}</strong> with fictional work in ${html(receipt.browser)}.</p>
<p><a href="capture-receipt.json">Capture details and screenshot hashes (JSON)</a> · <a href="../index.html">Return to the handbook</a></p></footer>
</body></html>
`;
}
