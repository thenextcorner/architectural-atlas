#!/usr/bin/env python3
"""Prerender per-building viewer pages.

Reads dist/index.html (built app shell) and writes dist/viewer/<slug>/index.html
for every story in repo/stories/*.json, with per-page head tags (title,
description, canonical, OG) plus the story content in a <dialog> that a floating
Story button opens. The story sits in the HTML source (good for SEO) but stays
hidden until the visitor opens it.

Run after `npm run build`, before deploy:
    npm run build && python3 prerender-viewer.py
"""
import html
import json
import os
import re
import shutil

REPO = os.path.dirname(os.path.abspath(__file__))
DIST = os.path.join(REPO, "dist")
STORIES = os.path.join(REPO, "stories")
BASE = "https://architecturalatlas.com"

# Bonus AI concept posters: one per building, shown only on that building's
# page at the end of the Story dialog, after the sections and before Sources.
# The note is approved copy; keep each building's wording word for word.
BONUS_POSTERS = {
    "colosseum": {
        "image": "bonus-poster.png",
        "alt": "AI-generated exploded-view poster of the Colosseum",
        "note": "An AI-generated poster of the exploded Colosseum (ChatGPT). An artistic impression, not the verified Atlas poster: the crowd is imagined, the velarium is shown as a full canopy, and the dates are approximate. The verified story is above.",
        "download": "colosseum-concept-poster.png",
        "label": "Download the poster (PNG, 1536 x 1024)",
    },
    "brandenburg-gate": {
        "image": "bonus-poster.png",
        "alt": "AI-generated exploded-view poster of the Brandenburg Gate",
        "note": "An AI-generated poster of the exploded Brandenburg Gate (ChatGPT). An artistic impression, not the verified Atlas poster: the roof frame, pavilions and footings are shown separated for illustration, and the column height reads 15.8 m here against 15 m in the Atlas story. The verified story is above.",
        "download": "brandenburg-gate-concept-poster.png",
        "label": "Download the poster (PNG, 1536 x 1024)",
    },
    "golden-gate": {
        "image": "bonus-poster.jpg",
        "alt": "AI-generated exploded-view poster of the Golden Gate Bridge",
        "note": "An AI-generated poster of the exploded Golden Gate Bridge (ChatGPT). An artistic impression, not the verified Atlas poster: the structure is shown pulled apart for illustration, and some figures are approximate. The verified story is above.",
        "download": "golden-gate-concept-poster.jpg",
        "label": "Download the poster (JPG, 1672 x 941)",
    },
    "empire-state": {
        "image": "bonus-poster.jpg",
        "alt": "AI-generated exploded-view poster of the Empire State Building",
        "note": "An AI-generated poster of the exploded Empire State Building (ChatGPT). An artistic impression, not the verified Atlas poster: the elevator count reads 22 here; the building has 73 elevators. The verified story is above.",
        "download": "empire-state-concept-poster.jpg",
        "label": "Download the poster (JPG, 1536 x 1024)",
    },
    "el-castillo": {
        "image": "bonus-poster.jpg",
        "alt": "AI-generated exploded-view poster of El Castillo",
        "note": "An AI-generated poster of the exploded El Castillo (ChatGPT). An artistic impression, not the verified Atlas poster: the height reads 24 m here against 30 m in the Atlas story (24 m of pyramid plus 6 m of summit temple), the date range starts in the 8th century while the visible pyramid dates to about 900 to 1000 CE, and the 365-step count is presented as fact where the story calls it a possible reading. The verified story is above.",
        "download": "el-castillo-concept-poster.jpg",
        "label": "Download the poster (JPG, 1448 x 1086)",
    },
    "burj-khalifa": {
        "image": "bonus-poster.jpg",
        "alt": "AI-generated exploded-view poster of the Burj Khalifa",
        "note": "An AI-generated poster of the exploded Burj Khalifa (ChatGPT). An artistic impression, not the verified Atlas poster: the height reads 828 m here against 829.8 m in the Atlas story, and the spire reads about 200 m against 242.5 m in the story. The verified story is above.",
        "download": "burj-khalifa-concept-poster.jpg",
        "label": "Download the poster (JPG, 1448 x 1086)",
    },
    "burj-al-arab": {
        "image": "bonus-poster.jpg",
        "alt": "AI-generated exploded-view poster of the Burj Al Arab",
        "note": "An AI-generated poster of the exploded Burj Al Arab (ChatGPT). An artistic impression, not the verified Atlas poster: it calls the hotel '7-star', where the Atlas story says it is officially 5-star deluxe and the seven-star label was never used by the hotel. The verified story is above.",
        "download": "burj-al-arab-concept-poster.jpg",
        "label": "Download the poster (JPG, 1536 x 1024)",
    },
}

STORY_CSS = """
.story-fab{position:fixed;right:18px;bottom:18px;z-index:60;display:flex;gap:10px}
.story-fab button.story-btn{display:inline-flex;align-items:center;gap:8px;padding:13px 22px;border:1px solid rgba(255,255,255,.28);border-radius:999px;background:#20242b;color:#fff;font-size:15px;font-weight:700;letter-spacing:.2px;cursor:pointer;box-shadow:0 6px 22px rgba(0,0,0,.4);animation:fab-in .55s cubic-bezier(.2,.9,.3,1.2) backwards}
.story-fab button.story-btn:nth-child(2){animation-delay:.12s}
.story-fab button.story-btn:nth-child(3){animation-delay:.24s}
.story-fab button.story-btn:hover{background:#3a424c;transform:translateY(-1px)}
.story-btn svg{flex:none}
@keyframes fab-in{0%{transform:translateY(16px) scale(.9);opacity:0}100%{transform:translateY(0) scale(1);opacity:1}}
.story-dialog{border:0;border-radius:16px;padding:0;max-width:700px;width:calc(100vw - 48px);max-height:calc(100vh - 80px)}
.story-dialog::backdrop{background:rgba(10,14,18,.65)}
.story-body{padding:28px 30px;max-height:calc(100vh - 80px);overflow-y:auto;font-family:'Helvetica Neue',Arial,sans-serif;color:#20242b;line-height:1.65}
.story-body h2{font-size:26px;margin:0 0 6px;letter-spacing:-.5px}
.story-body h3{font-size:19px;margin:30px 0 6px}
.story-body h3 span{color:#6c7883;font-weight:400;font-size:15px;margin-left:8px}
.story-intro{color:#3a424c;font-size:16px}
.story-body figure{margin:18px 0}
.story-body figure img{width:100%;border-radius:10px;display:block}
.story-body figure video{width:100%;border-radius:10px;display:block;background:#000}
.yt-wrap{position:relative;padding-bottom:56.25%;height:0;overflow:hidden;border-radius:10px;background:#000}
.yt-wrap iframe{position:absolute;top:0;left:0;width:100%;height:100%;border:0}
.story-body figcaption{font-size:12.5px;color:#6c7883;margin-top:6px}
.bonus-download{display:inline-block;margin-top:4px;padding:10px 20px;border-radius:999px;background:#20242b;color:#fff;font-size:14px;font-weight:700;text-decoration:none}
.bonus-download:hover{background:#3a424c}
.story-sources{font-size:12.5px;color:#6c7883;border-top:1px solid #e3e6e8;margin-top:30px;padding-top:14px}
.story-close{display:block;margin:22px auto 4px;padding:10px 26px;border:0;border-radius:999px;background:#20242b;color:#fff;font-size:14px;font-weight:600;cursor:pointer}
details.transcript{margin-top:10px;font-size:13.5px}
details.transcript summary{cursor:pointer;font-weight:600;color:#3a424c}
details.transcript p{margin:8px 0 0;color:#3a424c;line-height:1.6}
.timeline{list-style:none;margin:18px 0 0;padding:0}
.timeline li{position:relative;padding:0 0 22px 22px;border-left:2px solid #dfe3e6;margin-left:6px}
.timeline li:last-child{padding-bottom:4px}
.timeline li::before{content:'';position:absolute;left:-7px;top:5px;width:12px;height:12px;border-radius:50%;background:#20242b}
.timeline .tl-date{font-weight:700;font-size:14px}
.timeline .tl-text{margin:2px 0 0;font-size:15px;color:#3a424c}
.map-frame{width:100%;height:420px;border:0;border-radius:10px;margin-top:14px}
.lights-agenda{list-style:none;margin:0 0 20px;padding:0}
.lights-agenda li{display:flex;align-items:center;gap:10px;padding:8px 0;border-bottom:1px solid #18253612;font-size:14px}
.lights-date{font-weight:700;min-width:56px;color:#20242b}
.lights-dots{display:flex;gap:4px}
.lights-dot{width:14px;height:14px;border-radius:50%;display:inline-block;border:1px solid #00000022}
.lights-label{color:#3a424c}
.lights-gallery{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:16px;margin:0 0 20px}
.lights-gallery figure{margin:0}
.lights-gallery img{width:100%;border-radius:8px;display:block}
.lights-gallery figcaption{font-size:12px;color:#6c7883;margin-top:6px;line-height:1.5}
@media(max-width:767px){.story-fab{display:none}}
@media(max-height:600px) and (orientation:landscape){.story-fab{display:none}}
""".strip()

STORY_JS = """
(function(){var ds={story:'storyDialog',timeline:'timelineDialog',map:'mapDialog',lights:'lightsDialog'};
Object.keys(ds).forEach(function(k){var b=document.getElementById(k+'Btn'),d=document.getElementById(ds[k]);
if(!b||!d||!d.showModal)return;
b.addEventListener('click',function(){d.showModal();});
d.addEventListener('click',function(e){if(e.target===d)d.close();});});})();
""".strip()


def esc(t):
    return html.escape(t, quote=True)


def slugify(t):
    return re.sub(r"[^a-z0-9]+", "-", t.lower()).strip("-")


WIKI = {
    "Q82425": "https://en.wikipedia.org/wiki/Brandenburg_Gate",
    "Q152229": "https://en.wikipedia.org/wiki/Frederick_William_II_of_Prussia",
    "Q313181": "https://en.wikipedia.org/wiki/Carl_Gotthard_Langhans",
    "Q51989": "https://en.wikipedia.org/wiki/Johann_Gottfried_Schadow",
    "Q517": "https://en.wikipedia.org/wiki/Napoleon",
    "Q151759": "https://en.wikipedia.org/wiki/Karl_Friedrich_Schinkel",
    "Q9960": "https://en.wikipedia.org/wiki/Ronald_Reagan",
    "Q2518": "https://en.wikipedia.org/wiki/Helmut_Kohl",
    "Q57241": "https://en.wikipedia.org/wiki/Hans_Modrow",
    "Q201927": "https://en.wikipedia.org/wiki/David_Hasselhoff",
    "Q9696": "https://en.wikipedia.org/wiki/John_F._Kennedy",
}


def json_ld(story, slug, page_url, og_image):
    """Entity graph: the structure, its people, and its key events."""
    ent = story.get("entities", {})
    c = story.get("coordinates", {})
    graph = []
    building_id = f"{page_url}#building"
    person_ids = {}

    def person_node(p):
        qid = p.get("wikidata", "")
        pid = f"{page_url}#person-{slugify(p['name'])}"
        person_ids[p["name"]] = pid
        same_as = [f"https://www.wikidata.org/wiki/{qid}"] if qid else []
        if qid and WIKI.get(qid):
            same_as.append(WIKI[qid])
        return {"@type": "Person", "@id": pid, "name": p["name"],
                "description": p.get("role", ""),
                "sameAs": same_as}

    people = [person_node(story["entities"]["architect"])] if ent.get("architect") else []
    people += [person_node(p) for p in ent.get("people", [])]

    building = {
        "@type": "LandmarksOrHistoricalBuildings", "@id": building_id,
        "name": story["title"], "description": story["description"],
        "url": page_url, "image": og_image,
        "sameAs": [f"https://www.wikidata.org/wiki/{ent.get('wikidata', '')}",
                   WIKI.get(ent.get("wikidata", ""), "")],
        "geo": {"@type": "GeoCoordinates",
                "latitude": c.get("lat"), "longitude": c.get("lng")},
        "address": {"@type": "PostalAddress",
                    "addressLocality": "Berlin", "addressCountry": "DE"},
        "dateBuilt": "1791",
    }
    arch = ent.get("architect")
    if arch and arch["name"] in person_ids:
        building["architect"] = {"@id": person_ids[arch["name"]]}

    events = []
    for i, ev in enumerate(ent.get("events", [])):
        node = {"@type": "Event", "@id": f"{page_url}#event-{i}",
                "name": ev["name"], "startDate": ev["start"],
                "location": {"@id": building_id}}
        if ev.get("end"):
            node["endDate"] = ev["end"]
        events.append(node)

    graph.append({
        "@type": "WebPage", "@id": page_url, "url": page_url,
        "name": story["page_title"], "description": story["description"],
        "about": {"@id": building_id}, "mainEntity": {"@id": building_id},
    })
    graph.append(building)
    graph.extend(people)
    graph.extend(events)
    graph.append({
        "@type": "BreadcrumbList", "@id": f"{page_url}#breadcrumb",
        "itemListElement": [
            {"@type": "ListItem", "position": 1, "name": "Architectural Atlas",
             "item": BASE + "/"},
            {"@type": "ListItem", "position": 2, "name": story["title"],
             "item": page_url},
        ],
    })
    # VideoObject nodes for embedded clips
    for sec in story.get("sections", []):
        vobjs = []
        if sec.get("video"):
            vobjs.append({"file": sec["video"], "caption": sec.get("video_caption", ""),
                          "credit": sec.get("video_credit", "")})
        vobjs.extend(sec.get("videos", []))
        for v in vobjs:
            vnode = {
                "@type": "VideoObject",
                "@id": f"{page_url}#video-{slugify(v['file'].rsplit('.', 1)[0])}",
                "name": v.get("caption", story["title"]),
                "description": f"{v.get('caption', '')} {v.get('credit', '')}".strip(),
                "contentUrl": f"{BASE}/viewer/{slug}/{v['file']}",
                "embedUrl": page_url,
                "uploadDate": "2026-10-08",
            }
            if v.get("poster"):
                vnode["thumbnailUrl"] = f"{BASE}/viewer/{slug}/{v['poster']}"
            if v.get("duration"):
                vnode["duration"] = v["duration"]
            graph.append(vnode)
    return {"@context": "https://schema.org", "@graph": graph}


def _icon(paths):
    inner = "".join(paths)
    return (f'<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" '
            f'stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{inner}</svg>')


ICON_STORY = _icon(['<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V2H6.5A2.5 2.5 0 0 0 4 4.5v15z"/>',
                    '<path d="M4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5"/>'])
ICON_TIMELINE = _icon(['<circle cx="12" cy="12" r="10"/>', '<path d="M12 6v6l4 2"/>'])
ICON_MAP = _icon(['<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/>',
                  '<circle cx="12" cy="10" r="3"/>'])
ICON_LIGHTS = _icon(['<path d="M9 18h6"/>', '<path d="M10 22h4"/>',
                     '<path d="M12 2a7 7 0 0 0-4 12.7c.6.5 1 1.4 1 2.3h6c0-.9.4-1.8 1-2.3A7 7 0 0 0 12 2z"/>'])


def lights_dialog(slug):
    if slug == 'empire-state':
        return _esb_lights_dialog()
    if slug == 'tower':
        return _eiffel_lights_dialog()
    return ''


def _esb_lights_dialog():
    """Tower Lights overlay for the Empire State Building: agenda + gallery."""
    # Load the lighting schedule
    import os
    sched_path = os.path.join(os.path.dirname(__file__), 'public', 'leaderboard', 'lights-schedule.json')
    try:
        sched = json.load(open(sched_path)).get('schedule', {})
    except Exception:
        sched = {}
    # Filter to upcoming dates (today and future), sorted, limit 12
    from datetime import date
    today = date.today().isoformat()
    upcoming = sorted([(d, v) for d, v in sched.items() if d >= today])[:12]

    parts = ['<dialog id="lightsDialog" class="story-dialog" aria-labelledby="lightsTitle">']
    parts.append('<div class="story-body">')
    parts.append('<h2 id="lightsTitle">Tower Lights</h2>')
    parts.append('<p>The Empire State Building is normally lit in white. Special colors mark cultural events, holidays, commemorations, and New York sports teams.</p>')

    if upcoming:
        parts.append('<h3>Upcoming lightings</h3>')
        parts.append('<ul class="lights-agenda">')
        for d, v in upcoming:
            label = esc(v.get('label', 'Special lighting'))
            colors = v.get('colors', [])
            dots = ''.join(f'<span class="lights-dot" style="background:{esc(c)}"></span>' for c in colors)
            # Format date as "Oct 12"
            try:
                from datetime import datetime
                dt = datetime.strptime(d, '%Y-%m-%d')
                datestr = dt.strftime('%b %-d')
            except Exception:
                datestr = d
            parts.append(f'<li><span class="lights-date">{datestr}</span><span class="lights-dots">{dots}</span><span class="lights-label">{label}</span></li>')
        parts.append('</ul>')

    parts.append('<h3>Gallery</h3>')
    parts.append('<div class="lights-gallery">')
    gallery = [
        ('tower-blue-orange.jpg', 'Amousey', 'CC BY 2.0', 'The tower in blue and orange.'),
        ('tower-red-white-blue.jpg', 'Victorgrigas', 'CC BY 2.0', 'Red, white and blue for the September 11 memorial.'),
        ('tower-rainbow.jpg', 'Fæ', 'CC BY 2.0', 'Rainbow colors for Pride 2015.'),
    ]
    for fname, author, lic, caption in gallery:
        parts.append(f'<figure><img src="/viewer/empire-state/{fname}" alt="{esc(caption)}" loading="lazy"/>'
                     f'<figcaption>{esc(caption)} Photo: {esc(author)}, {esc(lic)}.</figcaption></figure>')
    parts.append('</div>')
    parts.append('<form method="dialog"><button class="story-close">Close</button></form>')
    parts.append('</div></dialog>')
    return '\n'.join(parts)


def _eiffel_lights_dialog():
    """Tower Lights overlay for the Eiffel Tower: tonight, sparkles, gallery."""
    import os
    lights_path = os.path.join(os.path.dirname(__file__), 'public', 'leaderboard', 'lights.json')
    try:
        et = json.load(open(lights_path)).get('et', {})
    except Exception:
        et = {}
    label = esc(et.get('label', 'golden with white sparkles'))
    colors = et.get('colors', [])
    dots = ''.join(f'<span class="lights-dot" style="background:{esc(c)}"></span>' for c in colors)

    parts = ['<dialog id="lightsDialog" class="story-dialog" aria-labelledby="lightsTitle">']
    parts.append('<div class="story-body">')
    parts.append('<h2 id="lightsTitle">Tower Lights</h2>')
    parts.append('<p>Every evening the Eiffel Tower puts on its golden covering. It is lit from '
                 'within the structure by 336 projectors with orange sodium lamps, a design by '
                 'lighting engineer Pierre Bideau installed in 1985. Twilight sensors switch it '
                 'on automatically as darkness falls.</p>')
    parts.append('<ul class="lights-agenda">')
    parts.append(f'<li><span class="lights-date">Tonight</span><span class="lights-dots">{dots}</span>'
                 f'<span class="lights-label">{label}</span></li>')
    parts.append('</ul>')
    parts.append('<p style="font-size:13px;color:#6c7883">Tonight\'s lighting is checked daily '
                 'against the official Eiffel Tower sources.</p>')
    parts.append('<h3>The sparkles and the beacon</h3>')
    parts.append('<p>On top of the gold, 20,000 flashing lights make the tower sparkle for five '
                 'minutes at the start of every hour. The sparkles and the summit beacon were '
                 'unveiled on December 31, 1999, as a temporary millennium show; they were so '
                 'popular that a permanent installation followed in 2003. The beacon\'s crossed '
                 'beams sweep a full circle over Paris. Everything switches off at 23:45, so the '
                 'last sparkle of the night is at 23:00.</p>')
    parts.append('<h3>Special colors</h3>')
    parts.append('<p>For causes and events the gold gives way to color: blue for Europe Day, '
                 'pink every October for breast cancer awareness, the colors of the French flag '
                 'in mourning, and green for the 2007 Rugby World Cup, when the tower\'s base '
                 'became the pitch under a giant ball.</p>')
    parts.append('<h3>Gallery</h3>')
    parts.append('<div class="lights-gallery">')
    gallery = [
        ('tower-sparkling.jpg', 'Erik Drost', 'CC BY 2.0', 'The hourly sparkle over the gold.'),
        ('tower-pink.jpg', 'Voyages etc...', 'CC BY 2.0', 'Pink for October, breast cancer awareness month.'),
        ('tower-blue.jpg', 'Adrian.lifa', 'CC BY-SA 3.0', 'Blue, as worn for Europe Day.'),
    ]
    for fname, author, lic, caption in gallery:
        parts.append(f'<figure><img src="/viewer/tower/{fname}" alt="{esc(caption)}" loading="lazy"/>'
                     f'<figcaption>{esc(caption)} Photo: {esc(author)}, {esc(lic)}.</figcaption></figure>')
    parts.append('</div>')
    parts.append('<form method="dialog"><button class="story-close">Close</button></form>')
    parts.append('</div></dialog>')
    return '\n'.join(parts)


def story_dialog(story, slug):
    buttons = [
        f'<button id="storyBtn" class="story-btn" aria-haspopup="dialog">{ICON_STORY}<span>Story</span></button>',
        f'<button id="timelineBtn" class="story-btn" aria-haspopup="dialog">{ICON_TIMELINE}<span>Timeline</span></button>',
        f'<button id="mapBtn" class="story-btn" aria-haspopup="dialog">{ICON_MAP}<span>Map</span></button>',
    ]
    if slug in ('empire-state', 'tower'):
        buttons.append(f'<button id="lightsBtn" class="story-btn" aria-haspopup="dialog">{ICON_LIGHTS}<span>Lights</span></button>')
    parts = ['<div class="story-fab">' + ''.join(buttons) + '</div>']
    parts.append('<dialog id="storyDialog" class="story-dialog" aria-labelledby="storyTitle">')
    parts.append('<div class="story-body">')
    parts.append(f'<h2 id="storyTitle">{esc(story["story_title"])}</h2>')
    parts.append(f'<p class="story-intro">{esc(story["intro"])}</p>')
    for sec in story["sections"]:
        dates = f' <span>{esc(sec["dates"])}</span>' if sec.get("dates") else ""
        parts.append(f'<h3>{esc(sec["heading"])}{dates}</h3>')
        parts.append(f'<p>{esc(sec["body"])}</p>')
        vobjs = []
        if sec.get("video"):
            vobjs.append({"file": sec["video"], "caption": sec.get("video_caption", ""),
                          "credit": sec.get("video_credit", "")})
        vobjs.extend(sec.get("videos", []))
        for vobj in vobjs:
            vurl = f"/viewer/{slug}/{esc(vobj['file'])}"
            poster = f' poster="/viewer/{slug}/{esc(vobj["poster"])}"' if vobj.get("poster") else ""
            transcript = (f'<details class="transcript"><summary>Transcript</summary><p>{esc(vobj["transcript"])}</p></details>'
                          if vobj.get("transcript") else "")
            parts.append(f'<figure><video controls playsinline preload="none"{poster} src="{vurl}"></video>'
                         f'<figcaption>{esc(vobj.get("caption", ""))} {esc(vobj.get("credit", ""))}</figcaption>{transcript}</figure>')
        if sec.get("image"):
            img = f"/viewer/{slug}/{esc(sec['image'])}"
            parts.append(f'<figure><img loading="lazy" src="{img}" alt="{esc(sec.get("alt", sec["heading"]))}"/>'
                         f'<figcaption>{esc(sec.get("caption", ""))} {esc(sec.get("credit", ""))}</figcaption></figure>')
        if sec.get("youtube_id"):
            yid = esc(sec["youtube_id"])
            ycap = esc(sec.get("youtube_caption", ""))
            parts.append(f'<figure><div class="yt-wrap"><iframe src="https://www.youtube.com/embed/{yid}" '
                         f'title="{ycap or "Video"}" loading="lazy" '
                         f'allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" '
                         f'allowfullscreen></iframe></div>'
                         f'<figcaption>{ycap} '
                         f'<a href="https://www.youtube.com/watch?v={yid}" target="_blank" rel="noreferrer">Watch on YouTube</a>'
                         f'</figcaption></figure>')
    bonus = BONUS_POSTERS.get(slug)
    if bonus:
        parts.append('<h3>Bonus download: AI concept poster</h3>')
        parts.append(f'<figure><img loading="lazy" src="/viewer/{slug}/{bonus["image"]}" alt="{bonus["alt"]}"/>'
                     f'<figcaption>{bonus["note"]}</figcaption></figure>')
        parts.append(f'<p><a class="bonus-download" href="/viewer/{slug}/{bonus["image"]}" download="{bonus["download"]}">{bonus["label"]}</a></p>')
    parts.append(f'<p class="story-sources">Sources: {esc(story["sources"])}<br/>'
                 + "<br/>".join(esc(c) for c in story.get("photo_credits", [])) + "</p>")
    parts.append('<form method="dialog"><button class="story-close">Close</button></form>')
    parts.append("</div></dialog>")
    # timeline dialog
    parts.append('<dialog id="timelineDialog" class="story-dialog" aria-labelledby="timelineTitle">')
    parts.append('<div class="story-body">')
    parts.append(f'<h2 id="timelineTitle">Timeline: {esc(story["title"])}</h2>')
    parts.append('<ol class="timeline">')
    for ev in story.get("timeline", []):
        link = (f' <a href="{esc(ev["link"])}" target="_blank" rel="noreferrer">{esc(ev.get("link_label", "More"))}</a>'
                if ev.get("link") else "")
        parts.append(f'<li><div class="tl-date">{esc(ev["date"])}</div>'
                     f'<p class="tl-text">{esc(ev["text"])}{link}</p></li>')
    parts.append("</ol>")
    parts.append('<form method="dialog"><button class="story-close">Close</button></form>')
    parts.append("</div></dialog>")
    # map dialog
    c = story.get("coordinates")
    if c:
        lat, lng = c["lat"], c["lng"]
        bbox = f"{lng-0.02:.4f}%2C{lat-0.012:.4f}%2C{lng+0.02:.4f}%2C{lat+0.012:.4f}"
        src = (f"https://www.openstreetmap.org/export/embed.html?bbox={bbox}"
               f"&layer=mapnik&marker={lat}%2C{lng}")
        big = f"https://www.openstreetmap.org/?mlat={lat}&mlon={lng}#map=15/{lat}/{lng}"
        parts.append('<dialog id="mapDialog" class="story-dialog" aria-labelledby="mapTitle">')
        parts.append('<div class="story-body">')
        parts.append(f'<h2 id="mapTitle">Where: {esc(c["label"])}</h2>')
        parts.append(f'<iframe class="map-frame" title="Map of {esc(c["label"])}" src="{src}" loading="lazy"></iframe>')
        parts.append(f'<p style="font-size:13px"><a href="{big}" target="_blank" rel="noreferrer">Open a larger map</a> · Map data © OpenStreetMap contributors</p>')
        parts.append('<form method="dialog"><button class="story-close">Close</button></form>')
        parts.append("</div></dialog>")
    # hotspot data for the 3D viewer
    parts.append(lights_dialog(slug))
    hotspots = [{"title": h["title"], "text": h["text"], "part": h["part"]}
                for h in story.get("hotspots", [])]
    parts.append(f'<script>window.__HOTSPOTS__={json.dumps(hotspots, ensure_ascii=False)};</script>')
    return "\n".join(parts)


def prerender_one(path, story):
    slug = story["slug"]
    page_url = f"{BASE}/viewer/{slug}/"
    og_image = f"{BASE}/viewer/{slug}/og.jpg"
    page = open(path).read()

    # head tags
    page = re.sub(r"<title>.*?</title>", f"<title>{esc(story['page_title'])}</title>", page, count=1)
    page = re.sub(r'<meta name="description" content=".*?"/>',
                  f'<meta name="description" content="{esc(story["description"])}"/>', page, count=1)
    head_extra = (
        f'<link rel="canonical" href="{page_url}"/>'
        f'<meta property="og:type" content="article"/>'
        f'<meta property="og:title" content="{esc(story["page_title"])}"/>'
        f'<meta property="og:description" content="{esc(story["description"])}"/>'
        f'<meta property="og:url" content="{page_url}"/>'
        f'<meta property="og:image" content="{og_image}"/>'
        f'<meta property="og:image:width" content="1200"/>'
        f'<meta property="og:image:height" content="630"/>'
        f'<meta name="twitter:card" content="summary_large_image"/>'
        f"<style>{STORY_CSS}</style>"
        f'<script type="application/ld+json">{json.dumps(json_ld(story, slug, page_url, og_image), ensure_ascii=False)}</script>'
    )
    page = page.replace("</head>", head_extra + "</head>", 1)

    # story dialog + button + opener script before </body>
    inject = story_dialog(story, slug) + f"\n<script>{STORY_JS}</script>"
    page = page.replace("</body>", inject + "</body>", 1)

    # dash scrub
    assert "\u2014" not in page and "\u2013" not in page, "em/en dash in prerendered page"

    out_dir = os.path.join(DIST, "viewer", slug)
    os.makedirs(out_dir, exist_ok=True)
    out = os.path.join(out_dir, "index.html")
    open(out, "w").write(page)
    print("prerendered", out, len(page), "bytes")


def write_simple_shells(template):
    """Write the plain app shell to every published Simple variant route.

    The Simple variants (/viewer/<slug>-simple/) are app routes with no
    story page of their own; until now they were served by the Pages SPA
    fallback. Once dist/404.html exists, that fallback no longer applies
    and unmatched paths return a real 404, so the Simple routes need a
    physical page. The shell bytes are exactly what the fallback served,
    so behaviour for these routes does not change. Only published
    buildings (dist/models/index.json) get one; staged candidates stay
    unbuilt and correctly land on the 404 page.
    """
    index_path = os.path.join(DIST, "models", "index.json")
    entries = json.load(open(index_path))
    shell = open(template).read()
    count = 0
    for entry in entries:
        for variant in entry.get("variants", []):
            if variant.get("id") != "simple":
                continue
            slug = variant["slug"]
            out_dir = os.path.join(DIST, "viewer", slug)
            os.makedirs(out_dir, exist_ok=True)
            out = os.path.join(out_dir, "index.html")
            open(out, "w").write(shell)
            count += 1
            print("simple shell", out, len(shell), "bytes")
    print("wrote", count, "simple variant shells")


def prune_staged():
    """Remove staged (not yet revealed) structures from dist.

    The 39 candidate structures are fully prepared in the repo (stories,
    models, media) so they can be revealed one by one, but until a
    structure is published in dist/models/index.json it must not be
    reachable on the live site. The site's _redirects 404 rules for these
    routes never fired in any deployment, so the only reliable protection
    is to not ship the assets: this removes each staged structure's
    prerendered viewer page (and its copied media) and its model files
    from dist. Their routes then return the site 404 page, like any
    unknown address. Publishing a structure later only means adding it
    to models/index.json; nothing else changes here.
    """
    index_path = os.path.join(DIST, "models", "index.json")
    entries = json.load(open(index_path))
    published = {entry["slug"] for entry in entries}
    story_slugs = {
        f[: -len(".json")] for f in os.listdir(STORIES) if f.endswith(".json")
    }
    staged = sorted(story_slugs - published)
    removed_pages = 0
    for slug in staged:
        page_dir = os.path.join(DIST, "viewer", slug)
        if os.path.isdir(page_dir):
            shutil.rmtree(page_dir)
            removed_pages += 1
    removed_models = 0
    models_dir = os.path.join(DIST, "models")
    for slug in staged:
        for name in (slug, slug + "-0.bin", slug + "-simple", slug + "-simple-0.bin"):
            path = os.path.join(models_dir, name)
            if os.path.isdir(path):
                shutil.rmtree(path)
                removed_models += 1
            elif os.path.exists(path):
                os.remove(path)
                removed_models += 1
    print(
        "pruned staged structures:",
        len(staged),
        "pages removed:",
        removed_pages,
        "model files removed:",
        removed_models,
    )


def verify_embeds():
    """Fail loudly if a story declares a YouTube embed that did not render.

    The embed renderer was lost from the working tree in October 2026 and
    the Golden Gate page silently shipped without its Bond clip. A declared
    youtube_id with no rendered embed is a build error, never a quiet page.
    """
    missing = []
    checked = 0
    for name in sorted(f for f in os.listdir(STORIES) if f.endswith(".json")):
        story = json.load(open(os.path.join(STORIES, name)))
        page = os.path.join(DIST, "viewer", story["slug"], "index.html")
        if not os.path.exists(page):
            continue  # staged structure, pruned from this build
        html = open(page, encoding="utf-8").read()
        for sec in story.get("sections", []):
            yid = sec.get("youtube_id")
            if yid:
                checked += 1
                if f"youtube.com/embed/{yid}" not in html:
                    missing.append(f"{story['slug']}: youtube_id {yid} declared but no embed rendered")
    if missing:
        raise SystemExit("EMBED CHECK FAILED:\n" + "\n".join(missing))
    print(f"embed check: {checked} declared YouTube embed(s) rendered")


def main():
    template = os.path.join(DIST, "index.html")
    assert os.path.exists(template), "run npm run build first"
    names = sorted(f for f in os.listdir(STORIES) if f.endswith(".json"))
    assert names, "no stories found"
    for name in names:
        story = json.load(open(os.path.join(STORIES, name)))
        prerender_one(template, story)
    write_simple_shells(template)
    prune_staged()
    verify_embeds()


if __name__ == "__main__":
    main()
