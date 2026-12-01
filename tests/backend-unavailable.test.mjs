import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import ts from "typescript";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import * as jsx from "react/jsx-runtime";

function load(path, dependencies, globals = {}) {
  const code = ts.transpileModule(readFileSync(new URL(path, import.meta.url), "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
  const exports = {};
  new Function("require", "exports", ...Object.keys(globals), code)((name) => {
    if (name === "react/jsx-runtime") return jsx;
    if (name in dependencies) return dependencies[name];
    throw new Error(`Unexpected dependency ${name}`);
  }, exports, ...Object.values(globals));
  return exports;
}
function api(fetch, session = { accessToken: "synthetic-token" }) {
  return load("../src/lib/control-api.ts", {
    "server-only": {}, "next/headers": { cookies: async () => ({ get: () => undefined }) },
    "@/auth": { auth: async () => session },
  }, { fetch, process: { env: { CONTROL_API_URL: "https://control.example.invalid" } }, console: { warn() {} } });
}

test("transport failure is typed, does not expose request secrets, and is not retried", async () => {
  let calls = 0;
  const client = api(async () => { calls++; throw new TypeError("fetch failed: synthetic-token"); });
  await assert.rejects(client.getCurrentMembership(), error => {
    assert.equal(client.controlApiFailureCode(error), "control_api_unavailable");
    assert.doesNotMatch(error.message, /synthetic-token|example/);
    return true;
  });
  assert.equal(calls, 1);
});

test("HTTP authorization failures and successful responses keep their semantics", async () => {
  for (const status of [401, 403, 503]) {
    const client = api(async () => new Response(null, { status }));
    await assert.rejects(client.getCurrentMembership(), error => client.controlApiFailureCode(error) === `control_api_${status}`);
  }
  const client = api(async () => Response.json({ role: "operator" }));
  assert.deepEqual(await client.getCurrentMembership(), { role: "operator" });
});

test("missing session never reaches the backend", async () => {
  const client = api(async () => { throw new Error("must not fetch"); }, null);
  await assert.rejects(client.getCurrentMembership(), error => client.controlApiFailureCode(error) === "missing_session");
});

const unavailable = load("../src/components/operations-unavailable.tsx", {});
function layout(code) {
  return load("../src/app/app/layout.tsx", {
    "@/lib/control-api": { getCurrentMembership: async () => { throw { code }; }, controlApiFailureCode: error => error.code },
    "@/components/operations-unavailable": unavailable,
    "@/components/administrative-assistant": { AdministrativeAssistant: () => null },
    "@/components/workspace-sidebar": { WorkspaceSidebar: () => null },
    "next/navigation": { redirect: url => { throw new Error(`redirect:${url}`); } },
  }).default;
}
test("membership outage renders recovery without children or authenticated actions", async () => {
  for (const code of ["control_api_unavailable", "control_api_500", "control_api_503"]) {
    const node = await layout(code)({ children: React.createElement("p", null, "private-content") });
    const html = renderToStaticMarkup(node);
    assert.match(html, /servicio de operaciones no está disponible/);
    assert.match(html, /Reintentar/);
    assert.doesNotMatch(html, /private-content|synthetic-token/);
  }
});
test("auth redirects survive the outage fallback and unknown errors still propagate", async () => {
  for (const [code, path] of [["missing_session", "/login?reason=session"], ["control_api_401", "/login?reason=session"], ["control_api_403", "/access"]]) {
    await assert.rejects(layout(code)({ children: null }), error => error.message === `redirect:${path}`);
  }
  await assert.rejects(layout("unexpected")({ children: null }), error => error.code === "unexpected");
});
test("retry requests fresh server rendering rather than repeating a business action", () => {
  let reloads = 0;
  const component = load("../src/components/operations-unavailable.tsx", {}, { window: { location: { reload() { reloads++; } } } });
  const tree = component.OperationsUnavailable();
  tree.props.children[3].props.children.props.onClick();
  assert.equal(reloads, 1);
});

test("public readiness fails closed without exposing the backend address or response", async () => {
  for (const mode of ["missing", "network", "not-ready", "http-failure", "ready"]) {
    const probe = load("../src/app/api/ready/route.ts", {}, {
      process: { env: mode === "missing" ? {} : { CONTROL_API_URL: "https://private.example.invalid/" } },
      fetch: async (url, init) => {
        assert.equal(url, "https://private.example.invalid/ready");
        assert.equal(init.cache, "no-store");
        assert.ok(init.signal);
        if (mode === "network") throw new TypeError("private network details");
        return Response.json({ status: mode === "ready" ? "ready" : "not_ready", private: "synthetic-token" }, { status: mode === "http-failure" ? 503 : 200 });
      },
    });
    const response = await probe.GET();
    assert.equal(response.status, mode === "ready" ? 200 : 503);
    const text = await response.text();
    assert.doesNotMatch(text, /private|synthetic-token/);
    assert.equal(JSON.parse(text).checks.operations, mode === "ready");
  }
});
