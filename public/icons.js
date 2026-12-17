// Lucide 1.94.0, see LUCIDE-LICENSE.txt. Custom CipherTalk mark.
const shapes={
  "lock": [
    [
      "circle",
      {
        "cx": "12",
        "cy": "16",
        "r": "1"
      }
    ],
    [
      "rect",
      {
        "x": "3",
        "y": "10",
        "width": "18",
        "height": "12",
        "rx": "2"
      }
    ],
    [
      "path",
      {
        "d": "M7 10V7a5 5 0 0 1 10 0v3"
      }
    ]
  ],
  "send": [
    [
      "path",
      {
        "d": "M10.03 15.76a3 3 0 0 0-1.8-1.8l-5.71-2.08a1 1 0 0 1 .1-1.8l17-7a1 1 0 0 1 1.3 1.3l-7 17a1 1 0 0 1-1.86-.04z"
      }
    ],
    [
      "path",
      {
        "d": "M20.7 3.3 9.34 14.66"
      }
    ]
  ],
  "out": [
    [
      "path",
      {
        "d": "m16 17 5-5-5-5"
      }
    ],
    [
      "path",
      {
        "d": "M21 12H9"
      }
    ],
    [
      "path",
      {
        "d": "M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"
      }
    ]
  ],
  "info": [
    [
      "path",
      {
        "d": "M12 10a2 2 0 0 0-2 2c0 1.02-.1 2.51-.26 4"
      }
    ],
    [
      "path",
      {
        "d": "M14 13.12c0 2.38 0 6.38-1 8.88"
      }
    ],
    [
      "path",
      {
        "d": "M17.29 21.02c.12-.6.43-2.3.5-3.02"
      }
    ],
    [
      "path",
      {
        "d": "M2 12a10 10 0 0 1 18-6"
      }
    ],
    [
      "path",
      {
        "d": "M2 16h.01"
      }
    ],
    [
      "path",
      {
        "d": "M21.8 16c.2-2 .131-5.354 0-6"
      }
    ],
    [
      "path",
      {
        "d": "M5 19.5C5.5 18 6 15 6 12a6 6 0 0 1 .34-2"
      }
    ],
    [
      "path",
      {
        "d": "M8.65 22c.21-.66.45-1.32.57-2"
      }
    ],
    [
      "path",
      {
        "d": "M9 6.8a6 6 0 0 1 9 5.2v2"
      }
    ]
  ],
  "back": [
    [
      "path",
      {
        "d": "m12 19-7-7 7-7"
      }
    ],
    [
      "path",
      {
        "d": "M19 12H5"
      }
    ]
  ],
  "close": [
    [
      "path",
      {
        "d": "M18 6 6 18"
      }
    ],
    [
      "path",
      {
        "d": "m6 6 12 12"
      }
    ]
  ],
  "arrow": [
    [
      "path",
      {
        "d": "M5 12h14"
      }
    ],
    [
      "path",
      {
        "d": "m12 5 7 7-7 7"
      }
    ]
  ],
  "search": [
    [
      "path",
      {
        "d": "m21 21-4.34-4.34"
      }
    ],
    [
      "circle",
      {
        "cx": "11",
        "cy": "11",
        "r": "8"
      }
    ]
  ],
  "eye": [
    [
      "path",
      {
        "d": "M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"
      }
    ],
    [
      "circle",
      {
        "cx": "12",
        "cy": "12",
        "r": "3"
      }
    ]
  ],
  "hidden": [
    [
      "path",
      {
        "d": "M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.8 10.8 0 0 1-1.444 2.49"
      }
    ],
    [
      "path",
      {
        "d": "M14.084 14.158a3 3 0 0 1-4.242-4.242"
      }
    ],
    [
      "path",
      {
        "d": "M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143"
      }
    ],
    [
      "path",
      {
        "d": "m2 2 20 20"
      }
    ]
  ],
  "activity": [
    [
      "path",
      {
        "d": "M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2"
      }
    ]
  ],
  "check": [
    [
      "path",
      {
        "d": "M20 6 9 17l-5-5"
      }
    ]
  ],
  "chat": [
    [
      "path",
      {
        "d": "M16 10a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 14.286V4a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"
      }
    ],
    [
      "path",
      {
        "d": "M20 9a2 2 0 0 1 2 2v10.286a.71.71 0 0 1-1.212.502l-2.202-2.202A2 2 0 0 0 17.172 19H10a2 2 0 0 1-2-2v-1"
      }
    ]
  ],
  "safe": [
    [
      "path",
      {
        "d": "M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"
      }
    ],
    [
      "path",
      {
        "d": "m9 12 2 2 4-4"
      }
    ]
  ],
  "logo": [
    [
      "path",
      {
        "fill": "currentColor",
        "stroke": "none",
        "fill-rule": "evenodd",
        "d": "M2 11C2 5.6 6 2 12 2s10 3.6 10 9-4.1 9-10 9H9l-6 3 1.2-6C2.7 15.6 2 13.5 2 11Zm10-4.5a3 3 0 0 0-1.4 5.65L9.75 16h4.5l-.85-3.85A3 3 0 0 0 12 6.5Z"
      }
    ]
  ]
};
export function icon(key) {
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
 svg.setAttribute('viewBox','0 0 24 24')
 svg.setAttribute('aria-hidden','true')
 for(const [tag,attrs] of shapes[key]){
  const shape=document.createElementNS(svg.namespaceURI,tag)
  for(const [name,value] of Object.entries(attrs))shape.setAttribute(name,value)
  svg.append(shape)
 }
 return svg
}
for (const e of document.querySelectorAll("[data-i]"))
  e.prepend(icon(e.dataset.i));
export const $ = (s) => document.getElementById(s);
export function node(tag, cls, text) {
  const e = document.createElement(tag);
  e.className = cls;
  e.textContent = text ?? "";
  return e;
}
export async function api(path, payload = {}) {
  const res = await fetch("/" + path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const body = await res.json();
  if (!res.ok) throw Error(body.error);
  return body;
}
export const time = (ts) =>
  new Date(ts).toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
  });
