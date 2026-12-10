import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { publicUrl } from "./public-url";

function request(url: string, headers: Record<string, string> = {}): Request {
  return new Request(url, { headers });
}

describe("publicUrl", () => {
  const saved = process.env.APP_BASE_URL;

  beforeEach(() => {
    delete process.env.APP_BASE_URL;
  });

  afterEach(() => {
    if (saved === undefined) {
      delete process.env.APP_BASE_URL;
    } else {
      process.env.APP_BASE_URL = saved;
    }
  });

  it("pins the public origin from APP_BASE_URL", () => {
    process.env.APP_BASE_URL = "https://aegora.example";
    const url = publicUrl("/overview", request("http://0.0.0.0:3000/auth/callback"));
    assert.equal(url.toString(), "https://aegora.example/overview");
  });

  it("prefers APP_BASE_URL over a forwarded host", () => {
    process.env.APP_BASE_URL = "https://aegora.example";
    const url = publicUrl("/overview", request("http://0.0.0.0:3000", { "x-forwarded-host": "wrong.example" }));
    assert.equal(url.host, "aegora.example");
  });

  it("uses the forwarded host and proto when APP_BASE_URL is unset", () => {
    const url = publicUrl(
      "/login?signedOut=1",
      request("http://0.0.0.0:3000/auth/logout", {
        "x-forwarded-host": "console.example",
        "x-forwarded-proto": "https",
      }),
    );
    assert.equal(url.toString(), "https://console.example/login?signedOut=1");
  });

  it("defaults the forwarded scheme to https", () => {
    const url = publicUrl("/overview", request("http://0.0.0.0:3000", { "x-forwarded-host": "console.example" }));
    assert.equal(url.protocol, "https:");
  });

  it("takes the first entry of a forwarded host list", () => {
    const url = publicUrl(
      "/overview",
      request("http://0.0.0.0:3000", { "x-forwarded-host": "console.example, inner.example" }),
    );
    assert.equal(url.host, "console.example");
  });

  it("falls back to the request origin when nothing names the public host", () => {
    const url = publicUrl("/overview", request("http://localhost:3000/anything"));
    assert.equal(url.toString(), "http://localhost:3000/overview");
  });
});
