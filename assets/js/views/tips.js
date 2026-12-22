// What makes a good photo: shown in the customizer and in the photo guide.
import { html } from "../lib/dom.js";

export function photoTips(level = 2) {
  const H = level === 3 ? html`<h3 class="h-small">What makes a good photo</h3>` : html`<h2 class="h-small">What makes a good photo</h2>`;
  return html`<div class="tips">
    ${H}
    <ul class="ticks">
      <li>One pet, looking toward the camera</li>
      <li>Eyes clear, both ears in the frame</li>
      <li>Even daylight. Dark coats need extra light</li>
      <li>The original photo, not a screenshot</li>
    </ul>
  </div>`;
}
