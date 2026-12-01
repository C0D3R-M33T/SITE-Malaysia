# Independent framework oracle

The exact EATIF v0.1 document was verified against SHA-256 `4cc2b3f6681a03d3a55b25a7a76f9f46bb2171303d50587414b67d00e187d472`. Sections 5, 6 and 9 supplied semantic states, decision rules and fictional case outcomes. The [predeclared expectation file](oracle/expected-oracle-results.json) contains fixed values recorded before the observed output was generated. Its SHA-256 is `b1299eb2c39caf7b2cfe25b149dbe67c0a067ddf62ef4ee5175763bf5b405ad6`.

**46 of 46 checks passed.** The observed receipt includes every expected and observed value and binds the test to the exact fixture, policy and domain implementation hashes. This evaluates technical behaviour on the executed examples. It supplies no independent professional assessment or validation of the framework.

| Tests | Observation |
|---|---|
| Worked cases A and B | Both mapped-existence claims supported as narrow statements. A retained electricity, water, land and current flood gaps. B conditionally supported grid service subject to reinforcement, supported its scoped water claim and retained planning and current flood gaps. A2 had a separately supported preliminary plan. A6 remained insufficient in both. |
| Worked case C | Two matching qualifying contrary statements remained conflicting after enquiry closure. Exact scoped supersession and a new confirmed 80 MW limit contradicted the prior 120 MW configuration. New requirement, claim, action and obligation revisions supported review of the separate 80 MW configuration. Earlier assessment reasoning and arguments remained unchanged. |
| Action-gate controls | Missing policy/authority and empty mandatory obligations failed closed. An external commitment remained a referral while the incompatible obligation stayed visible. Bounded and unbounded conditional cases diverged, and a deliberate regional-rank reversal changed no policy output. |
| Evidence and aggregation controls | Scope mismatch, outside applicability, expiry, ineligible material contrary records, ALL, authorised ANY, explicit applicability review and a protected duty produced their separately declared outcomes. |
| Custody and validation | Rejected cross-project and dangling references, duplicate revisions and a corrupted exact action inside a historical snapshot. The assessed outputs and archived graph carried no automatic decision. |

From the project directory, run `node tests/eatif-reference-oracle.cjs /path/to/verified/EATIF_Framework_Specification_and_Theoretical_Development_Report_v0.1.docx`. The optional source path is validated before the suite. If omitted and the original DOCX is absent, the recorded source verification field is null. Execute `node tests/worksheet-browser.mjs` for the separate offline worksheet browser checks.

The [initial worked-case graph](oracle/fictional-rcea-cases.json) and [Case C with prospective snapshots and a successor](oracle/fictional-case-c-revision.json) are technical fixtures. Keep them away from the neutral participant handout. Their distance and rank facts are fictional case inputs rather than assignments to real geographic cells. The observed log is [available as JSON](oracle/observed-oracle-results.json).
