let artSerial=0;
function emblem(size=32) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 40 40" fill="none" aria-hidden="true"><path d="M20 2 36 11v18L20 38 4 29V11Z" stroke="currentColor" stroke-width="1.5"/><path d="M20 6 30 14l-3 12-7 8-7-8-3-12Z" stroke="currentColor" stroke-width="1.3"/><path d="m12 15 7 4-4 3Zm16 0-7 4 4 3Z" fill="currentColor"/><path d="M20 21v10" stroke="currentColor"/></svg>`;
}
function ghost(c={},x=0,y=0,w=300,h=430) {
  const k='g'+(++artSerial), a=/^#[0-9a-f]{6}$/i.test(c.aura)?c.aura:'#42b9d5', e=/^#[0-9a-f]{6}$/i.test(c.eyes)?c.eyes:a;
  const crystal=c.body==='Crystal', smoke=c.body==='Smoke', shadow=c.body==='Shadow', armor=c.mantle==='Armor', mantle=c.mantle==='Mantle', crown=c.mask==='Crown';
  return `<svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="0 0 300 430" overflow="visible" aria-hidden="true">
  <defs>
   <radialGradient id="${k}halo"><stop stop-color="${a}" stop-opacity=".35"/><stop offset="1" stop-color="${a}" stop-opacity="0"/></radialGradient>
   <linearGradient id="${k}robe" x1="0" y1=".1" x2="1" y2=".8"><stop stop-color="${a}" stop-opacity=".85"/><stop offset=".19" stop-color="#223d50"/><stop offset=".43" stop-color="#101b2b"/><stop offset=".67" stop-color="#263e50"/><stop offset=".83" stop-color="#101a29"/><stop offset="1" stop-color="${a}" stop-opacity=".65"/></linearGradient>
   <linearGradient id="${k}hood" x1="0" y1="0" x2=".85" y2="1"><stop stop-color="${shadow?'#303048':'#668696'}"/><stop offset=".18" stop-color="${a}" stop-opacity=".8"/><stop offset=".39" stop-color="#263c50"/><stop offset=".68" stop-color="#101927"/><stop offset="1" stop-color="#395568"/></linearGradient>
   <linearGradient id="${k}fade" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${a}" stop-opacity=".7"/><stop offset="1" stop-color="${a}" stop-opacity="0"/></linearGradient>
   <filter id="${k}glow" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="4"/></filter>
  </defs>
  <ellipse cx="150" cy="205" rx="155" ry="205" fill="url(#${k}halo)"/>
  <g class="ghost-float">
  <path d="M70 283 Q51 335 76 360 Q91 381 52 408 Q103 390 114 359 Q104 396 126 421 Q132 397 151 374 Q146 408 171 423 Q163 391 191 368 Q205 355 232 370 Q213 341 221 307Z" fill="url(#${k}fade)" opacity=".8"/>
  <path d="M112 112 Q87 120 59 140 Q39 161 29 204 L9 264 Q25 270 47 253 L79 216 Q70 252 54 297 L39 343 Q58 336 79 318 L74 361 Q98 347 115 329 L109 373 Q131 355 149 334 Q164 368 189 379 L184 345 Q207 363 230 357 Q210 319 207 285 L224 307 Q241 317 262 313 Q239 278 233 244 L259 263 Q275 272 291 262 Q270 220 260 182 Q251 151 222 137 L187 115Z" fill="url(#${k}robe)" stroke="${a}" stroke-opacity=".58" stroke-width="1.4"/>
  <g fill="none" stroke-linecap="round">
   <path d="M61 150 Q85 149 109 132 M47 172 Q58 186 74 192 M28 232 Q43 237 57 226 M230 151 Q247 162 251 183 M246 217 Q253 240 278 255" stroke="${a}" opacity=".65" stroke-width="2"/>
   <path d="M91 166 Q96 217 72 284 L57 325 M104 174 Q105 235 84 299 M119 185 Q113 249 104 300 L92 337 M133 201 Q133 279 117 332 M153 197 Q147 264 150 316 M172 187 Q174 255 188 301 L206 340 M194 172 Q196 228 216 271" stroke="#91b6c9" opacity=".28" stroke-width="2"/>
   <path d="M82 185 Q86 218 70 248 M111 216 Q105 268 94 291 M161 229 Q163 295 177 330 M203 210 Q207 252 226 283" stroke="${a}" opacity=".42"/>
   <path d="M53 289 Q81 275 94 251 M211 260 Q223 283 240 290" stroke="#101926" stroke-width="5" opacity=".7"/>
  </g>
  ${mantle?'<path d="M101 117 Q64 121 40 151 L23 195 Q64 169 102 160 L122 174 150 161 180 174 198 159 Q241 169 278 195 L260 151 Q237 120 199 117Z" fill="url(#'+k+'hood)" stroke="'+a+'" stroke-opacity=".6"/><path d="M45 151 Q85 136 112 151 M255 151 Q215 136 188 151" fill="none" stroke="'+a+'" opacity=".55"/>':''}
  ${shadow?'<g fill="#080b15" opacity=".7"><path d="M97 178 Q96 242 62 307 L88 280 108 203Z"/><path d="M151 184 Q137 262 147 318 L164 287 165 193Z"/><path d="M196 170 Q192 238 224 300 L213 249Z"/></g>':''}
  ${armor?'<path d="M55 142 92 122 113 143 84 168 45 174ZM190 140 213 123 251 145 262 173 218 167Z" fill="#455d6b" stroke="#8caeb9"/>':''}
  <path d="M102 122 Q79 103 86 74 Q96 32 137 12 Q159 3 183 22 Q208 43 214 83 Q216 106 193 130 L169 153 126 151Z" fill="url(#${k}hood)" stroke="${a}" stroke-opacity=".8" stroke-width="1.7"/>
  <path d="M92 85 Q109 44 144 24 Q160 16 177 30 M99 104 Q111 115 126 124 M199 105 Q190 117 177 127" fill="none" stroke="#b4dce4" stroke-opacity=".48" stroke-width="2"/>
  <path d="M110 79 Q120 46 149 38 Q176 41 191 77 L184 105 151 137 119 107Z" fill="#080e19" stroke="#527081" stroke-width="2"/>
  <path d="M119 79 149 55 182 79 174 105 150 126 126 104Z" fill="#121e2b" stroke="${a}" stroke-opacity=".36"/>
  ${c.mask==='Hollow'?'<ellipse cx="150" cy="96" rx="13" ry="23" fill="#070c15"/>':'<path d="m124 84 22 10-12 4-10-6Zm52 0-22 10 12 4 10-6Z" fill="'+e+'" filter="url(#'+k+'glow)" opacity=".9"/><path d="m124 84 22 10-12 4-10-6Zm52 0-22 10 12 4 10-6Z" fill="'+e+'"/><path d="m150 86-5 19 5 5 5-5Z" fill="#436071"/>'}
  ${crown?'<path d="m120 73 4-17 15 11 11-22 12 22 15-11 4 17-31 9Z" fill="#466376" stroke="'+a+'"/>':''}
  <path d="M99 116 Q124 142 150 152 Q179 143 198 118 L190 141 152 170 112 144Z" fill="url(#${k}hood)" stroke="${a}" stroke-opacity=".6"/>
  <path d="m150 151 7 9-7 10-7-10Z" fill="${e}"/><path d="M150 170v27" stroke="${a}" opacity=".7"/>
  <path d="M79 145 Q106 151 118 170 M221 145 Q194 151 182 170" fill="none" stroke="${a}" opacity=".7"/>
  ${crystal?'<g fill="#8bdce8" fill-opacity=".55" stroke="#b5f4ff"><path d="m55 151 6-26 11 17-5 18Z"/><path d="m223 144 12-22 7 29-12 9Z"/><path d="m130 191 8-13 6 20-9 13Z"/></g>':''}
  ${smoke?'<path d="M27 271 Q8 290 47 304 T42 347 M258 290 Q297 306 268 332 T250 363" fill="none" stroke="'+a+'" stroke-opacity=".3" stroke-width="7"/>':''}
  </g>
  ${c.particles===false?'':Array.from({length:17},(_,i)=>`<circle cx="${18+(i*47)%270}" cy="${35+(i*71)%355}" r="${i%3===0?2:1}" fill="${a}" opacity="${.25+(i%4)*.14}"/>`).join('')}
  </svg>`;
}
function arenaArt(c) {
  const k='scene'+(++artSerial);
  return `<svg class="arena-art" viewBox="${matchMedia('(max-width: 640px)').matches?'270 0 750 480':'0 0 1040 480'}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
  <defs>
   <radialGradient id="${k}sky" cx="68%" cy="43%" r="63%"><stop stop-color="#315469"/><stop offset=".35" stop-color="#162c41"/><stop offset=".72" stop-color="#101b2c"/><stop offset="1" stop-color="#0c1421"/></radialGradient>
   <radialGradient id="${k}light"><stop stop-color="#83d8e8" stop-opacity=".33"/><stop offset=".58" stop-color="#42b9d5" stop-opacity=".09"/><stop offset="1" stop-color="#42b9d5" stop-opacity="0"/></radialGradient>
   <linearGradient id="${k}stone" x2="1" y2="1"><stop stop-color="#34465a"/><stop offset=".42" stop-color="#19273a"/><stop offset="1" stop-color="#0b1421"/></linearGradient>
   <linearGradient id="${k}floor" x2="0" y2="1"><stop stop-color="#20374b"/><stop offset="1" stop-color="#0a111d"/></linearGradient>
   <linearGradient id="${k}fade"><stop stop-color="#101a29"/><stop offset=".28" stop-color="#101a29" stop-opacity=".85"/><stop offset=".55" stop-color="#101a29" stop-opacity="0"/></linearGradient>
   <pattern id="${k}grain" width="5" height="5" patternUnits="userSpaceOnUse"><circle cx="1" cy="2" r=".6" fill="#a5c6d2" opacity=".16"/></pattern>
  </defs>
  <path fill="url(#${k}sky)" d="M0 0h1040v480H0z"/>
  <g opacity=".46" fill="#101b2b">
   <path d="M0 298V100l20-26 18 24v48l17-14 17 20v146ZM286 295V142l16-30 14 30v45l15-11 19 25v100ZM849 299V134l20-32 15 32v30l18-24 17 27v132ZM944 301V102l22-40 24 40v39l22-16 28 25v152Z"/>
  </g>
  <g fill="none" stroke="#5b788c" opacity=".35">
   <path d="M330 297V146Q363 56 648 10 Q885 44 930 150V300" stroke-width="13"/>
   <path d="M348 294V154Q384 74 647 29 Q871 56 911 157V299" stroke-width="2"/>
   <path d="M373 295V172Q412 89 648 48 Q847 74 885 174V300" stroke-width="7"/>
   <path d="M389 292V180Q427 106 647 66 Q823 89 865 182V299"/>
  </g>
  <g fill="url(#${k}stone)" stroke="#405368" stroke-opacity=".55">
  ${[304,345,888,931,997].map((x,i)=>`<g><path d="M${x} 300v-150l-7-12 3-18 12-14 12 14 3 18-7 12v150Z"/><path d="M${x-8} 284h34v14h-34z M${x-6} 145h30v8h-30z"/><path d="M${x+5} 155v124m8-124v124" fill="none"/></g>`).join('')}
  </g>
  <ellipse cx="648" cy="212" rx="245" ry="226" fill="url(#${k}light)"/>
  <g fill="none" stroke="#70b5c9">
   <ellipse cx="648" cy="196" rx="151" ry="170" opacity=".35" stroke-width="1.5"/>
   <ellipse cx="648" cy="196" rx="142" ry="160" opacity=".24"/>
   <ellipse cx="648" cy="196" rx="132" ry="150" opacity=".15" stroke-dasharray="3 9"/>
   ${Array.from({length:48},(_,i)=>{let a=i*Math.PI/24;let x=648+155*Math.cos(a),y=196+174*Math.sin(a),xx=648+(i%4===0?163:158)*Math.cos(a),yy=196+(i%4===0?182:177)*Math.sin(a);return `<path d="M${x} ${y}L${xx} ${yy}" opacity=".5"/>`}).join('')}
  </g>
  <path d="M0 300 Q480 274 1040 302V480H0Z" fill="url(#${k}floor)"/>
  <g fill="none" stroke="#416378" opacity=".5">
   <ellipse cx="648" cy="361" rx="256" ry="54"/><ellipse cx="648" cy="361" rx="233" ry="46"/><ellipse cx="648" cy="361" rx="191" ry="36"/>
   <path d="M0 480 559 298M173 480 595 298M377 480 626 298M648 480V299M887 480 689 298M1040 447 722 298M1040 359 749 298"/>
   <path d="M0 322h1040M0 346h1040M0 389h1040M0 452h1040" opacity=".45"/>
  </g>
  <ellipse cx="648" cy="364" rx="151" ry="26" fill="#050b13" opacity=".72"/>
  <ellipse cx="648" cy="365" rx="110" ry="13" fill="#42b9d5" opacity=".13"/>
  <g class="hero-ghost">${ghost(c,510,37,276,326)}</g>
  <g fill="#8dd7e5">
  ${Array.from({length:55},(_,i)=>`<circle cx="${270+(i*97)%770}" cy="${12+(i*53)%350}" r="${i%5===0?1.8:.85}" opacity="${.15+(i%5)*.1}"/>`).join('')}
  </g>
  <path fill="url(#${k}grain)" d="M0 0h1040v480H0z" opacity=".45"/>
  <path fill="url(#${k}fade)" d="M0 0h1040v480H0z"/>
  </svg>`;
}
function icon(name,size=22) {
 const paths={
  play:'<path d="m8 5 11 7-11 7z"/>',
  spark:'<path d="m12 2 2.4 7.6L22 12l-7.6 2.4L12 22l-2.4-7.6L2 12l7.6-2.4Z"/>',
  users:'<circle cx="9" cy="8" r="3"/><path d="M2 20v-2a7 7 0 0 1 14 0v2M16 5a3 3 0 0 1 0 6m2 3a6 6 0 0 1 4 6"/>',
  bolt:'<path d="m13 2-9 12h7l-1 8 10-13h-7z"/>',
  eye:'<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
  trophy:'<path d="M7 3h10v7a5 5 0 0 1-10 0Zm0 2H3v3a5 5 0 0 0 5 5m9-8h4v3a5 5 0 0 1-5 5m-4 2v5m-5 1h10"/>',
  book:'<path d="M3 4h7l2 2 2-2h7v15h-7l-2 2-2-2H3Zm9 2v15"/>',
  arrow:'<path d="M3 12h17m-6-6 6 6-6 6"/>',
  shield:'<path d="m12 2 9 4v6c0 5-5 8-9 10-4-2-9-5-9-10V6Z"/>',
  sliders:'<path d="M4 6h16M4 12h16M4 18h16"/><circle cx="8" cy="6" r="2"/><circle cx="15" cy="12" r="2"/><circle cx="10" cy="18" r="2"/>',
  target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  lock:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V6a4 4 0 0 1 8 0v4"/>',
  close:'<path d="m6 6 12 12M18 6 6 18"/>'
 };
 return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name]||''}</svg>`;
}
