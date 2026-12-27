// Runs the route against a fake Claude API on localhost, so no key or network is needed.
import http from "node:http";
import type { AddressInfo } from "node:net";
import { NextRequest } from "next/server";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { POST } from "./route";

type Reply = { status: number; text?: string[]; stop?: string };
let next: Reply = { status: 200 };
let lastBody: Record<string, unknown> = {};
let lastBeta = "";
let server: http.Server;

const sse = (type: string, data: object) => `event: ${type}\ndata: ${JSON.stringify({ type, ...data })}\n\n`;

beforeAll(async () => {
  server = http.createServer((req, res) => {
    let raw = "";
    req.on("data", (c) => (raw += c));
    req.on("end", () => {
      lastBody = JSON.parse(raw);
      lastBeta = String(req.headers["anthropic-beta"] ?? "");
      if (next.status !== 200) {
        res.writeHead(next.status, { "content-type": "application/json" });
        res.end(JSON.stringify({ type: "error", error: { type: "authentication_error", message: "invalid x-api-key" } }));
        return;
      }
      res.writeHead(200, { "content-type": "text/event-stream" });
      res.write(sse("message_start", { message: { id: "msg_1", type: "message", role: "assistant", model: "claude-opus-5-6", content: [], stop_reason: null, stop_sequence: null, usage: { input_tokens: 10, output_tokens: 1 } } }));
      res.write(sse("content_block_start", { index: 0, content_block: { type: "text", text: "" } }));
      for (const t of next.text ?? []) res.write(sse("content_block_delta", { index: 0, delta: { type: "text_delta", text: t } }));
      res.write(sse("content_block_stop", { index: 0 }));
      res.write(sse("message_delta", { delta: { stop_reason: next.stop ?? "end_turn", stop_sequence: null }, usage: { output_tokens: 5 } }));
      res.end(sse("message_stop", {}));
    });
  });
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  process.env.ANTHROPIC_BASE_URL = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  process.env.ANTHROPIC_API_KEY = "test-key";
});
afterAll(() => server.close());

const body = { context: "Today: 2026-01-15", messages: [{ role: "user", text: "Which room suits me?" }] };
const call = (b: unknown = body, cookie = "fm_session=demo") =>
  POST(new NextRequest("http://localhost/api/assistant", { method: "POST", body: JSON.stringify(b), headers: { cookie, "content-type": "application/json" } }));

describe("POST /api/assistant", () => {
  it("streams the reply text and sends the expected request", async () => {
    next = { status: 200, text: ["Room 2 ", "fits best."] };
    const res = await call();
    expect(res.status).toBe(200);
    expect(await res.text()).toBe("Room 2 fits best.");
    expect(lastBody.model).toBe("claude-opus-5-6");
    expect(lastBody.fallbacks).toBe("default");
    expect(lastBeta).toContain("server-side-fallback-2026-07-01");
    expect(JSON.stringify(lastBody.system)).toContain("APP DATA\\nToday: 2026-01-15");
    expect(lastBody.messages).toEqual([{ role: "user", content: "Which room suits me?" }]);
  });

  it("says so when Claude declines", async () => {
    next = { status: 200, text: [], stop: "refusal" };
    expect(await (await call()).text()).toContain("I can't help with that one.");
  });

  it("needs a session and a valid body", async () => {
    expect((await call(body, "")).status).toBe(401);
    expect((await call({ context: "x", messages: [] })).status).toBe(400);
  });

  it("reports a rejected key as not connected", async () => {
    next = { status: 401 };
    const res = await call();
    expect(res.status).toBe(503);
    expect((await res.json()).error).toBe("not_connected");
  });
});
