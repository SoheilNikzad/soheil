import { lesson1Labs } from "./labs/lesson1.js";
import { lesson2Labs } from "./labs/lesson2.js";
import { lesson3Labs } from "./labs/lesson3.js";
import { lesson4Labs } from "./labs/lesson4.js";
import { lesson5Labs } from "./labs/lesson5.js";
import { lesson6Labs } from "./labs/lesson6.js";
import { lesson7Labs } from "./labs/lesson7.js";
import { lesson8Labs } from "./labs/lesson8.js";

const REGISTRY = {
  ...lesson1Labs,
  ...lesson2Labs,
  ...lesson3Labs,
  ...lesson4Labs,
  ...lesson5Labs,
  ...lesson6Labs,
  ...lesson7Labs,
  ...lesson8Labs
};

export function mountLab(el, lab) {
  const stage = el.querySelector(".lab-stage");
  if (!stage || !lab) return;
  const renderer = REGISTRY[lab.id];
  if (typeof renderer === "function") {
    stage.innerHTML = "";
    renderer(stage, lab);
  } else {
    stage.innerHTML = `<div class="lab-warn">ابزار ${lab.id} یافت نشد.</div>`;
  }
}
