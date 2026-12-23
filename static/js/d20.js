/* The archivist's die: a real icosahedron, drawn on a 2D canvas. Every face is flat, so an
   orthographic view of it is an affine map and the canvas can set each number straight onto
   its face. The roll turns the solid around one axis from the old face to the new one. */
(function () {
  "use strict";
  var box = document.querySelector("[data-d20]");
  if (!box) return;
  var button = box.querySelector("button");
  var canvas = box.querySelector("canvas");
  var result = document.getElementById("d20-result");
  var ctx = canvas.getContext("2d");
  var SIZE = canvas.width;
  var SCALE = SIZE * 0.245;
  var LIGHT = norm([-0.45, 0.75, 0.6]);
  var FLAVOR = {
    20: "Ein seltenes Zeichen: Das Archiv steht dir offen.",
    1: "Selbst der Chronist muss über diesen Wurf schmunzeln."
  };

  function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function norm(a) { var l = Math.hypot(a[0], a[1], a[2]); return [a[0] / l, a[1] / l, a[2] / l]; }
  function apply(m, v) { return [dot(m[0], v), dot(m[1], v), dot(m[2], v)]; }
  function transpose(m) { return [0, 1, 2].map(function (i) { return [m[0][i], m[1][i], m[2][i]]; }); }
  function multiply(a, b) { var t = transpose(b); return a.map(function (row) { return t.map(function (col) { return dot(row, col); }); }); }
  function rotation(axis, angle) {
    var c = Math.cos(angle), s = Math.sin(angle), t = 1 - c, x = axis[0], y = axis[1], z = axis[2];
    return [
      [t * x * x + c, t * x * y - s * z, t * x * z + s * y],
      [t * x * y + s * z, t * y * y + c, t * y * z - s * x],
      [t * x * z - s * y, t * y * z + s * x, t * z * z + c]
    ];
  }

  // The 12 corners and, from them, the 20 faces: every triple of corners one edge apart.
  var PHI = (1 + Math.sqrt(5)) / 2;
  var corners = [];
  [-1, 1].forEach(function (a) {
    [-PHI, PHI].forEach(function (b) { corners.push([0, a, b], [a, b, 0], [b, 0, a]); });
  });
  function near(a, b) { return Math.abs(Math.hypot.apply(null, sub(a, b)) - 2) < 0.01; }
  var faces = [];
  corners.forEach(function (a, i) {
    corners.forEach(function (b, j) {
      corners.forEach(function (c, k) {
        if (i >= j || j >= k || !near(a, b) || !near(b, c) || !near(a, c)) return;
        var centre = [0, 1, 2].map(function (n) { return (a[n] + b[n] + c[n]) / 3; });
        var n = norm(centre);
        var up = norm(sub(a, centre));
        faces.push({ points: [a, b, c], centre: centre, n: n, up: up, right: cross(up, n), number: 0 });
      });
    });
  });
  // Opposite faces add up to 21, as on every fair d20.
  var next = 1;
  faces.forEach(function (face) {
    if (face.number) return;
    var number = next % 2 ? next : 21 - next;
    next += 1;
    face.number = number;
    faces.find(function (other) { return dot(face.n, other.n) < -0.99; }).number = 21 - number;
  });

  // Resting pose for a face: towards the reader, upright, tipped a little so it reads as a solid.
  var TILT = multiply(rotation([1, 0, 0], 0.2), rotation([0, 1, 0], -0.16));
  function pose(number) {
    var face = faces.find(function (f) { return f.number === number; });
    return multiply(TILT, [face.right, face.up, face.n]);
  }

  function draw(m, lift) {
    var cx = SIZE / 2;
    var cy = SIZE / 2 - lift;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, SIZE, SIZE);
    ctx.lineJoin = "round";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    faces.forEach(function (face) {
      var n = apply(m, face.n);
      if (n[2] <= 0.01) return;
      var light = 0.16 + 0.84 * Math.max(0, dot(n, LIGHT));
      ctx.setTransform(1, 0, 0, 1, cx, cy);
      ctx.beginPath();
      face.points.forEach(function (p, i) {
        var q = apply(m, p);
        ctx[i ? "lineTo" : "moveTo"](q[0] * SCALE, -q[1] * SCALE);
      });
      ctx.closePath();
      ctx.fillStyle = "rgb(" + [150, 44, 30].map(function (c) { return Math.round(c * light + 8); }).join(",") + ")";
      ctx.fill();
      ctx.strokeStyle = "rgba(242,192,122," + (0.25 + 0.5 * light).toFixed(2) + ")";
      ctx.lineWidth = 2.5;
      ctx.stroke();
      var c = apply(m, face.centre), r = apply(m, face.right), u = apply(m, face.up);
      ctx.setTransform(r[0], -r[1], -u[0], u[1], cx + c[0] * SCALE, cy - c[1] * SCALE);
      ctx.fillStyle = "rgba(247,236,212," + Math.min(1, 0.25 + n[2] * n[2] * 0.85).toFixed(2) + ")";
      ctx.font = Math.round(SCALE * 0.78) + 'px "IM Fell Double Pica", serif';
      ctx.fillText(face.number === 6 || face.number === 9 ? face.number + "." : String(face.number), 0, SCALE * 0.06);
    });
  }

  var current = 20;
  var rolling = 0;
  var still = window.matchMedia("(prefers-reduced-motion: reduce)");

  function roll() {
    var number = Math.floor(Math.random() * 20) + 1;
    var from = pose(current);
    var to = pose(number);
    current = number;
    var say = function () {
      result.textContent = "Der Würfel zeigt " + number + ". " + (FLAVOR[number] || "");
    };
    window.cancelAnimationFrame(rolling);
    if (still.matches) { draw(to, 0); say(); return; }
    // One axis carries the old pose into the new one; three more full turns make it a throw.
    var turn = multiply(to, transpose(from));
    var axis = [turn[2][1] - turn[1][2], turn[0][2] - turn[2][0], turn[1][0] - turn[0][1]];
    var angle = Math.acos(Math.max(-1, Math.min(1, (turn[0][0] + turn[1][1] + turn[2][2] - 1) / 2)));
    axis = Math.hypot(axis[0], axis[1], axis[2]) < 1e-6 ? norm([1, 0.6, 0]) : norm(axis);
    var start = performance.now();
    result.textContent = "";
    (function step(now) {
      var t = Math.min(1, Math.max(0, now - start) / 1300);
      var ease = 1 - Math.pow(1 - t, 3);
      if (t === 1) { draw(to, 0); say(); return; }
      draw(multiply(rotation(axis, (angle + 6 * Math.PI) * ease), from), Math.abs(Math.sin(t * Math.PI * 2.5)) * (1 - t) * SIZE * 0.1);
      rolling = window.requestAnimationFrame(step);
    })(start);
  }

  box.hidden = false;
  button.addEventListener("click", roll);
  draw(pose(current), 0);
  // The numbers need the face; draw again once it has arrived.
  if (document.fonts) document.fonts.load('40px "IM Fell Double Pica"', "0.").then(function () { draw(pose(current), 0); });
}());
