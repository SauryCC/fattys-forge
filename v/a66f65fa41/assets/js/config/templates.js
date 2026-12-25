// Engraving templates. 10 units = 1 mm. Candidate dimensions pending sample testing.
// Source of truth: tools/templates.json (+ tools/shapes.json for the bone outline).
// tests/unit/core.test.mjs fails if the two drift apart.
export const TEMPLATES = {
 "bone": {
  "viewBox": [
   400,
   280
  ],
  "approxMm": [
   39,
   24
  ],
  "knobRadius": 65,
  "knobCenters": [
   [
    70,
    85
   ],
   [
    70,
    195
   ],
   [
    330,
    85
   ],
   [
    330,
    195
   ]
  ],
  "shaft": [
   70,
   36,
   330,
   244
  ],
  "filletRadius": 14,
  "hole": {
   "cx": 200,
   "cy": 64,
   "r": 10
  },
  "front": {
   "portrait": {
    "cx": 200,
    "cy": 146,
    "r": 56
   },
   "name": {
    "x": 200,
    "baseline": 230,
    "fontSize": 27,
    "maxWidth": 196,
    "letterSpacing": 0.06
   }
  },
  "back": {
   "lines": [
    {
     "x": 200,
     "baseline": 162,
     "fontSize": 36,
     "maxWidth": 300,
     "letterSpacing": 0.01
    },
    {
     "x": 200,
     "baseline": 212,
     "fontSize": 26,
     "maxWidth": 236,
     "letterSpacing": 0.04
    }
   ]
  },
  "path": "M11.0 57.6L8.9 62.7L7.2 68.0L5.9 73.9L5.2 79.2L5.0 86.5L5.2 90.8L5.9 96.1L7.2 102.0L8.9 107.3L11.0 112.4L13.7 117.6L16.7 122.3L20.0 126.6L23.9 130.8L25.8 133.6L27.0 136.9L27.3 138.9L27.3 141.1L26.9 143.5L25.8 146.4L23.9 149.2L20.0 153.4L17.0 157.3L13.7 162.4L11.0 167.6L8.4 174.2L7.2 178.0L6.1 182.9L5.2 189.2L5.0 196.5L5.2 200.8L5.9 206.1L7.2 212.0L8.9 217.3L10.7 221.7L13.7 227.6L17.0 232.7L20.0 236.6L22.9 239.8L28.4 245.0L32.7 248.3L37.4 251.3L42.6 254.0L49.2 256.6L53.0 257.8L57.9 258.9L64.2 259.8L71.5 260.0L75.8 259.8L81.1 259.1L87.0 257.8L92.3 256.1L97.4 254.0L102.6 251.3L107.3 248.3L110.7 245.8L113.5 244.6L115.9 244.1L282.4 244.0L285.3 244.3L288.1 245.2L289.8 246.1L292.7 248.3L297.4 251.3L301.6 253.5L307.7 256.1L313.0 257.8L318.9 259.1L324.2 259.8L328.5 260.0L335.8 259.8L341.1 259.1L346.6 257.9L352.3 256.1L358.4 253.5L362.6 251.3L367.3 248.3L371.6 245.0L374.8 242.1L380.0 236.6L383.3 232.3L386.3 227.6L389.0 222.4L391.1 217.3L392.8 212.0L394.1 206.1L394.8 200.8L395.0 193.5L394.8 189.2L394.1 183.9L392.8 178.0L391.1 172.7L389.0 167.6L386.3 162.4L383.3 157.7L380.0 153.4L376.1 149.2L374.2 146.4L373.0 143.1L372.7 141.1L372.7 138.9L373.1 136.5L374.2 133.6L376.1 130.8L380.0 126.6L383.0 122.7L386.3 117.6L389.0 112.4L391.6 105.8L392.8 102.0L393.9 97.1L394.8 90.8L395.0 83.5L394.8 79.2L394.1 73.9L392.8 68.0L391.1 62.7L389.3 58.3L386.3 52.4L383.0 47.3L380.0 43.4L377.1 40.2L371.6 35.0L367.3 31.7L362.6 28.7L357.4 26.0L350.8 23.4L347.0 22.2L342.1 21.1L335.8 20.2L328.5 20.0L324.2 20.2L318.9 20.9L313.0 22.2L307.7 23.9L302.6 26.0L297.4 28.7L292.7 31.7L289.3 34.2L286.5 35.4L284.1 35.9L117.6 36.0L114.7 35.7L111.9 34.8L110.2 33.9L107.3 31.7L102.6 28.7L98.4 26.5L92.3 23.9L87.0 22.2L81.1 20.9L75.8 20.2L71.5 20.0L64.2 20.2L58.9 20.9L53.4 22.1L47.7 23.9L41.6 26.5L37.4 28.7L32.7 31.7L28.4 35.0L25.2 37.9L20.0 43.4L16.7 47.7L13.7 52.4Z"
 },
 "disc": {
  "viewBox": [
   340,
   340
  ],
  "approxMm": [
   32,
   32
  ],
  "circle": {
   "cx": 170,
   "cy": 170,
   "r": 160
  },
  "hole": {
   "cx": 170,
   "cy": 34,
   "r": 11
  },
  "front": {
   "portrait": {
    "cx": 170,
    "cy": 172,
    "r": 106
   },
   "name": {
    "x": 170,
    "baseline": 306,
    "fontSize": 26,
    "maxWidth": 168,
    "letterSpacing": 0.08
   }
  },
  "back": {
   "lines": [
    {
     "x": 170,
     "baseline": 162,
     "fontSize": 30,
     "maxWidth": 250,
     "letterSpacing": 0.02
    },
    {
     "x": 170,
     "baseline": 208,
     "fontSize": 30,
     "maxWidth": 250,
     "letterSpacing": 0.02
    }
   ]
  }
 },
 "medal": {
  "rim": 11,
  "viewBox": [
   340,
   380
  ],
  "approxMm": [
   32,
   32
  ],
  "circle": {
   "cx": 170,
   "cy": 210,
   "r": 160
  },
  "tab": {
   "cx": 170,
   "cy": 32,
   "r": 27
  },
  "hole": {
   "cx": 170,
   "cy": 31,
   "r": 14.5
  },
  "front": {
   "portrait": {
    "cx": 170,
    "cy": 210,
    "r": 148
   }
  },
  "back": {
   "lines": [
    {
     "x": 170,
     "baseline": 202,
     "fontSize": 30,
     "maxWidth": 250,
     "letterSpacing": 0.02
    },
    {
     "x": 170,
     "baseline": 248,
     "fontSize": 30,
     "maxWidth": 250,
     "letterSpacing": 0.02
    }
   ]
  }
 },
 "pendant": {
  "viewBox": [
   200,
   200
  ],
  "approxMm": [
   19,
   19
  ],
  "circle": {
   "cx": 100,
   "cy": 100,
   "r": 95
  },
  "hole": {
   "cx": 100,
   "cy": 17,
   "r": 6
  },
  "front": {
   "portrait": {
    "cx": 100,
    "cy": 106,
    "r": 70
   }
  },
  "back": {
   "lines": [
    {
     "x": 100,
     "baseline": 96,
     "fontSize": 20,
     "maxWidth": 150,
     "letterSpacing": 0.04
    },
    {
     "x": 100,
     "baseline": 126,
     "fontSize": 20,
     "maxWidth": 150,
     "letterSpacing": 0.04
    }
   ]
  }
 }
};

// The same bone for Relief. Its raised rim takes up room, so the portrait sits higher and the name is higher and a little smaller.
TEMPLATES.boneRelief = {
  ...TEMPLATES.bone,
  rim: 8.5,
  front: { portrait: { cx: 200, cy: 143, r: 56 }, name: { x: 200, baseline: 224, fontSize: 25, maxWidth: 196, letterSpacing: 0.06 } },
};

// The same bone with the owner and their pet on it, laid out like the tag the owner approved on 2026-12-23: the two of them on the left, down to the rim, the words beside them.
// photo: the window the picture is seen through, an arch (`arch`: height of its round part) whose edge fades out over `fade`.
// words: a block around (x, centre) with `gap` between the lines. Heights are those of a capital letter. A typed line gets smaller when it is long, down to `min`;
// `letters` names its typeface in tag-widths.js. The last lines are the same on every tag.
TEMPLATES.boneDuo = {
  ...TEMPLATES.boneRelief,
  front: {
    photo: { x: 14, y: 30, w: 196, h: 222, arch: 100, fade: 12 },
    words: {
      x: 290,
      centre: 140.05,
      gap: 12,
      name: { letters: "name", cap: 31, min: 14.5, maxWidth: 126 },
      small: { letters: "small", cap: 13.2, min: 12, maxWidth: 126 },
      paw: { cap: 13.2, width: 114 },
      always: [
        { text: "IF I’M LOST,", cap: 13.2, width: 103 },
        { text: "CALL MY HUMAN", cap: 13.2, width: 123 },
      ],
    },
  },
};
