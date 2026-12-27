onmessage = function (e) {
  var flags = e.data.flags, global = flags.indexOf('g') > -1;
  var re = new RegExp(e.data.pattern, flags), matches = [], m, truncated = false;
  while ((m = re.exec(e.data.text)) !== null) {
    matches.push({ index: m.index, value: m[0], groups: m.slice(1) });
    if (!global) break;
    if (matches.length >= 500) { truncated = true; break; }
    if (m[0] === '') re.lastIndex += (re.unicode || re.unicodeSets) && e.data.text.codePointAt(re.lastIndex) > 0xffff ? 2 : 1;
  }
  postMessage({ matches: matches, truncated: truncated });
};
