#!/usr/bin/env python3
"""Build an explainer page from story.js and page.json, then test it.

Usage: python3 build.py <story.js> <page.json> <out.html>
"""
import html, json, os, re, subprocess, sys, tempfile

here = os.path.dirname(os.path.abspath(__file__))
story_path, page_path, out_path = sys.argv[1:4]
story = open(story_path).read()
page = json.load(open(page_path))
tpl = open(os.path.join(here, "template.html")).read()

for need in ("const S=[", "const Q=["):
    if need not in story:
        sys.exit(f"story.js must define {need}...]")

out = tpl.replace("/*STORY*/", story)
attr = lambda v: html.escape(v, quote=True)
out = out.replace("{{TITLE}}", attr(page["title"]))
out = out.replace("{{SEARCH}}", attr(page["search"]))
out = out.replace("{{H1}}", page["h1"])
out = out.replace("{{INTRO}}", page["intro"])
out = out.replace("{{NOTE}}", page["note"])
out = out.replace("{{SOURCES}}", "".join(
    f'<li><a href="{attr(s["url"])}">{html.escape(s["label"])}</a></li>' for s in page["sources"]))
left = re.findall(r"\{\{[A-Z]+\}\}", out)
if left:
    sys.exit(f"unfilled placeholders: {left}")
open(out_path, "w").write(out)

# Syntax check of the page script, then a run of every scene's drawing in node.
script = re.findall(r"<script>\n\{(.*)\}\n</script>", out, re.S)[-1]
kit = script[: script.index("/* ---------- player ---------- */")]
test = kit + r"""
let bad=0;
S.forEach((s,i)=>{try{D=[];const o=s.d(s);if(typeof o!=='string')throw Error('d() must return a string');if(!D.length&&!o)throw Error('draws nothing');
 const B=D.filter(k=>k.k==='board');B.forEach(k=>{if(k.bx<0||k.y<0||k.bx+k.w>960||k.y+k.h>440)console.warn(`scene ${i+1}: the board leaves the stage or sits under the captions`);
  D.forEach(a=>{if(['av','db','rack','crate'].includes(a.k)&&a.x>k.bx-45&&a.x<k.bx+k.w+45)console.warn(`scene ${i+1}: "${a.o?.name||a.label}" at x ${a.x} overlaps the board`)})})}catch(e){bad++;console.error(`scene ${i+1} "${s.t}": ${e.message}`)}
 if(!s.t||!s.k||!Array.isArray(s.n)||!s.n.length){bad++;console.error(`scene ${i+1}: needs t, k and n[]`)}
 s.n.forEach(l=>{if(l.split(/\s+/).length>32)console.warn(`scene ${i+1}: long caption (${l.split(/\s+/).length} words): ${l.slice(0,60)}...`)})});
Q.forEach((q,i)=>{if(q.length!==4||!(q[2]>=0&&q[2]<q[1].length)){bad++;console.error(`quiz ${i+1}: bad shape or answer index`)}});
const lines=S.reduce((a,s)=>a+s.n.length,0),words=S.reduce((a,s)=>a+s.n.join(' ').split(/\s+/).length,0);
console.log(`${S.length} scenes, ${lines} caption lines, ${Q.length} quiz questions, about ${Math.round(words*0.38/60)} min at 1x`);
process.exit(bad?1:0);
"""
with tempfile.NamedTemporaryFile("w", suffix=".js", delete=False) as f:
    f.write("const document={getElementById(){return null}};\n" + test)
    tmp = f.name
r = subprocess.run(["node", tmp], capture_output=True, text=True)
os.unlink(tmp)
print(r.stdout + r.stderr, end="")
if r.returncode:
    sys.exit("build failed: fix the errors above")
print(f"wrote {out_path}")
