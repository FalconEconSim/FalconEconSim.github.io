"""Build the three preview options for a week's step animations from its live figure page.

    python lab/animations/tools/build-options.py 7

writes lab/animations/weekN/add.html (animation first, then the existing predict figure) and
lab/animations/weekN/replace.html (the animation is the figure; predict figures and films removed).
lecture.html (full-screen set) is hand-written. The live weekN-viz.html is never touched.
"""
import re, sys, pathlib

ROOT = pathlib.Path(__file__).resolve().parents[3]
W = sys.argv[1] if len(sys.argv) > 1 else '7'
OUT = ROOT / 'lab' / 'animations' / ('week' + W)

# per-week: the prose that replaces each figure's predict-style intro on the "replace" page
REPLACE_INTRO = {
    '7': {
        '71': 'Profit is the gap between total revenue and total cost. Add one unit at a time and watch the gap grow, then shrink: the firm should keep producing while the next unit brings in more than it costs (MR &gt; MC).',
        '72': 'The profit rectangle has height P* &minus; SAC(q*) and width q*, so its area is total profit. Build it one piece at a time below, then change the price to see a loss.',
        '73': 'Lower the market price one dollar at a time. At each price the firm compares producing (where P = SMC) with shutting down and paying only its fixed cost.',
        '75': 'Raise the market price one dollar at a time. Each price gives one point (q, P) of the firm&rsquo;s supply curve, and together the points trace the SMC curve above the shutdown price.',
        '77': 'The market mechanism has three linked panels: the typical firm, the market, and the typical consumer. Step through one shock and watch it travel from one panel to the next.',
        '78': 'Market supply is the <strong>horizontal sum</strong> of all firm supply curves: at each price, add up the quantities each firm wants to supply. Add one firm at a time below.',
        '79': 'Each firm has the cost curves of Fig 7.8 (min SAC = $5.51 at q = 3.58). Demand rises; in the short run the price jumps and firms earn a profit. Step through the entry that follows, until the price is back at minimum average cost.',
    }
}

LEDE = {
    'add': 'Each figure now opens with a step-by-step animation: press <b>Next</b> (or the right arrow key) and watch one more step happen, with the numbers in a table beside it. Then answer the figure&rsquo;s question on the graph, as before.',
    'chapter': 'Every figure starts with a step-by-step animation: press <b>Play</b> to watch it run, or <b>Next</b> (or the right arrow key) to go one step at a time. Then try the figure yourself on the graph below it.',
    'studio': 'Each figure is a step-by-step animation in the style of the course films: press <b>Next</b> (or the right arrow key) and watch one more step happen, with the numbers in the ledger beside it. <b>Play</b> runs it by itself; <b>Back</b> undoes a step.',
    'replace': 'Each figure is a step-by-step animation: press <b>Next</b> (or the right arrow key) and watch one more step happen, with the numbers in a table beside it. <b>Play</b> runs it by itself; <b>Back</b> undoes a step.',
}
BANNER = ('<div style="background:#14181b;color:#fff;font:600 14px/1.4 \'Libre Franklin\',sans-serif;padding:10px 16px;text-align:center">'
          'Preview, option {letter} of 4: {name}. The live course page has not changed. '
          '<a href="index.html" style="color:#f3c6e2">Back to the options</a></div>')


CHAPTER_BANNER = ('<div style="background:#14181b;color:#fff;font:600 14px/1.4 \'Libre Franklin\',sans-serif;padding:10px 16px;text-align:center">'
                  'Preview: Week 7 with a contents list of animations at the top. The live course page has not changed.</div>')


def prefix_urls(html):
    def fix(m):
        attr, q, url = m.group(1), m.group(2), m.group(3)
        if re.match(r'^(https?:|#|mailto:|data:|//|\.\./)', url) or url == '':
            return m.group(0)
        return '%s=%s../../../%s%s' % (attr, q, url, q)
    return re.sub(r'\b(href|src|poster)=(["\'])([^"\']*)\2', fix, html)


def build(kind):
    src = (ROOT / ('week%s-viz.html' % W)).read_text(encoding='utf-8')
    html = src
    # head: animation styles after the kit styles (add) or in their place (replace)
    css = ('  <link rel="stylesheet" href="assets/anim/anim.css" />\n'
           '  <link rel="stylesheet" href="assets/anim/anim-site.css" />\n')
    html = html.replace('  <link rel="stylesheet" href="assets/predict/kit/kit-site.css" />\n',
                        '  <link rel="stylesheet" href="assets/predict/kit/kit-site.css" />\n' + css)
    html = html.replace('<meta name="viewport"', '<meta name="robots" content="noindex" />\n  <meta name="viewport"', 1)
    html = re.sub(r'<title>([^<]*)</title>', lambda m: '<title>' + m.group(1).replace('Interactive Figures', 'Animations preview (%s)' % kind) + '</title>', html, 1)

    # each section: the animation host goes in front of the film / predict figure
    def section(m):
        sec, sid = m.group(0), m.group(1)
        host = '<div class="an-bay"><div id="an-%s"></div></div>\n      ' % sid
        if kind in ('replace', 'studio'):
            sec = re.sub(r'\s*<figure class="film".*?</figure>', '', sec, flags=re.S)
            sec = re.sub(r'\s*<div class="kit-bay">.*?</div></div>', '', sec, flags=re.S)
            intro = REPLACE_INTRO.get(W, {}).get(sid)
            if intro:
                sec = re.sub(r'(<p class="fig-intro">).*?(</p>)', lambda mm: mm.group(1) + '\n      ' + intro + '\n    ' + mm.group(2), sec, 1, flags=re.S)
            sec = sec.replace('\n    </section>', '\n      ' + host.strip() + '\n    </section>')
        else:
            at = min([i for i in (sec.find('<figure class="film"'), sec.find('<div class="kit-bay">')) if i >= 0])
            sec = sec[:at] + host + sec[at:]
            sec = sec.replace('<div class="kit-bay">', '<p class="an-then">Your turn: answer it on the graph</p>\n      <div class="kit-bay">', 1)
        return sec
    html = re.sub(r'<section class="sec page" id="sec-(\d+)">.*?</section>', section, html, flags=re.S)
    if kind == 'chapter':
        html = html.replace('  </header>\n', '  </header>\n\n  <section class="sec page" id="contents"><nav id="an-contents" aria-label="Animations in this chapter"></nav></section>\n', 1)

    html = re.sub(r'(<p class="lede">).*?(</p>)', lambda m: m.group(1) + LEDE[kind] + m.group(2), html, 1, flags=re.S)

    scripts = ('  <!-- Step animations: engine and this week\'s animations (assets/anim/) -->\n'
               '  <script src="assets/anim/anim.js"></script>\n'
               '  <script src="assets/anim/week%(w)s.js"></script>\n'
               '  <script src="assets/anim/week%(w)s-cost.js"></script>\n'
               '  <script src="assets/anim/week%(w)s-market.js"></script>\n'
               '  <script>Anim.mountAll({ mode: \'embed\', look: \'%(look)s\', lectureHref: \'lecture.html?a={fig}%(lq)s\' });%(toc)s</script>\n') % {'w': W, 'look': 'studio' if kind in ('studio', 'chapter') else 'clean', 'lq': '&look=studio' if kind in ('studio', 'chapter') else '', 'toc': ' Anim.contents(document.getElementById(\'an-contents\'));' if kind == 'chapter' else ''}
    if kind in ('replace', 'studio'):
        # no predict kit: keep only the economics (models.js) that the animations use
        html = re.sub(r'  <link rel="stylesheet" href="assets/predict/kit/kit(-site)?\.css" />\n', '', html)
        html = re.sub(r'  <style id="kit-page-css">.*?</style>\n', '', html, flags=re.S)
        html = re.sub(r'  <script src="assets/predict/kit/kit\.js"></script>\n', '', html)
        html = re.sub(r'  <script src="assets/predict/week\d+/figs\.js"></script>\n', '', html)
        html = re.sub(r'  <script>Kit\.mount\(.*?</script>\n', '', html)
        html = html.replace('  <script src="assets/film.js"></script>\n', '')
        html = html.replace('</body>', scripts + '</body>')
    else:
        html = html.replace('</body>', scripts + '</body>')
    html = prefix_urls(html)
    # the lecture links stay relative to this folder
    html = html.replace("lectureHref: '../../../lecture.html", "lectureHref: 'lecture.html")
    letter, name = {'add': ('A', 'animations added to every figure'), 'replace': ('B', 'animations replace the figures'),
                    'studio': ('D', 'his step-by-step teaching in our films\' look'), 'chapter': ('', '')}[kind]
    banner = CHAPTER_BANNER if kind == 'chapter' else BANNER.format(letter=letter, name=name)
    html = html.replace('<body>\n', '<body>\n' + banner + '\n', 1)
    (OUT / (kind + '.html')).write_text(html, encoding='utf-8', newline='')
    print('wrote', OUT / (kind + '.html'))


OUT.mkdir(parents=True, exist_ok=True)
build('add')
build('replace')
build('studio')
build('chapter')
