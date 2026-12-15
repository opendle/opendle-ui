import assert from "node:assert/strict";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { HandleList, profileUrl } from "../dist/index.js";

test("profileUrl gives a stable profile address or null", () => {
  assert.equal(
    profileUrl("instagram", "@Elise.B"),
    "https://www.instagram.com/Elise.B/",
  );
  assert.equal(
    profileUrl("youtube", "ClaireVoyer"),
    "https://www.youtube.com/@ClaireVoyer",
  );
  assert.equal(profileUrl("facebook", "page"), null);
  assert.equal(profileUrl("youtube", "@"), null);
});

test("HandleList keeps the case and shows each handle one time", () => {
  const markup = renderToStaticMarkup(
    React.createElement(HandleList, {
      network: "youtube",
      handles: ["@ClaireVoyer", "clairevoyer", "EliseBelai"],
    }),
  );
  assert.equal(markup.match(/class="od-handle"/g)?.length, 2);
  assert.match(
    markup,
    /<a class="od-handle" href="https:\/\/www.youtube.com\/@ClaireVoyer" rel="noreferrer" target="_blank">@ClaireVoyer<\/a>/,
  );
  const plain = renderToStaticMarkup(
    React.createElement(HandleList, { network: "facebook", handles: ["Page"] }),
  );
  assert.match(plain, /<span class="od-handle">@Page<\/span>/);
});
