const graph = document.querySelector(".graph-stage");
const controls = document.querySelector(".graph-controls");
const buttons = controls.querySelectorAll("button");
const edges = graph.querySelectorAll("[data-edge]");
const title = document.querySelector("#graph-title");
const description = document.querySelector("#graph-description");
const resultTitle = document.querySelector(".graph-result-title");
const resultDescription = document.querySelector(".graph-result-description");

const modes = {
  packing: {
    edges: ["ab", "ac", "bc"],
    title: "Triangle packing in the complete graph K4",
    description:
      "Four vertices A, B, C and D, with an edge between every pair. The highlighted edges AB, BC and AC form one triangle. No two triangles in this graph are edge-disjoint.",
    result: "Maximum packing: 1 triangle.",
    explanation: "Every two triangles share an edge.",
  },
  cover: {
    edges: ["ab", "cd"],
    title: "Triangle edge cover in the complete graph K4",
    description:
      "Four vertices A, B, C and D, with an edge between every pair. The highlighted edges AB and CD together meet all four triangles. No single edge meets every triangle.",
    result: "Minimum cover: 2 edges.",
    explanation: "These two edges meet all four triangles.",
  },
};

for (const button of buttons) {
  button.addEventListener("click", () => {
    const mode = button.dataset.mode;
    const selection = modes[mode];

    graph.dataset.mode = mode;
    for (const edge of edges) {
      edge.classList.toggle(
        "is-selected",
        selection.edges.includes(edge.dataset.edge),
      );
    }
    for (const control of buttons) {
      control.setAttribute("aria-pressed", String(control === button));
    }
    title.textContent = selection.title;
    description.textContent = selection.description;
    resultTitle.textContent = selection.result;
    resultDescription.textContent = selection.explanation;
  });
}

controls.hidden = false;
