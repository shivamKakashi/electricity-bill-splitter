import { request, setRetryHandler } from "./api";

const reply = (status, data = {}) => ({ ok: status < 400, status, json: async () => data });
const blocked = () => Promise.reject(new TypeError("Failed to fetch"));

// Runs a request while skipping through the waits.
const run = async (...args) => {
  let done = false;
  const result = request(...args).then((data) => ({ data }), (error) => ({ error: error.message }));
  result.then(() => { done = true; });
  for (let i = 0; i < 200 && !done; i++) {
    jest.advanceTimersByTime(1000);
    await Promise.resolve();
  }
  return result;
};

beforeEach(() => {
  jest.useFakeTimers();
  localStorage.clear();
  global.fetch = jest.fn();
});
afterEach(() => jest.useRealTimers());

test("retries until the server answers, and says so meanwhile", async () => {
  const seen = [];
  setRetryHandler((n) => seen.push(n));
  global.fetch.mockImplementationOnce(blocked).mockResolvedValueOnce(reply(429)).mockResolvedValueOnce(reply(200, { a: 1 }));
  expect(await run("/properties")).toEqual({ data: { a: 1 } });
  expect(global.fetch).toHaveBeenCalledTimes(3);
  expect(seen).toEqual([1, 0, 1, 0]);
});

test("gives up after five tries", async () => {
  global.fetch.mockImplementation(blocked);
  expect((await run("/properties")).error).toMatch(/Can't reach the server/);
  expect(global.fetch).toHaveBeenCalledTimes(5);
});

test("a lost connection does not repeat a request that could happen twice", async () => {
  global.fetch.mockImplementation(blocked);
  await run("/properties", { method: "POST", json: {} });
  await run("/properties/1", { method: "DELETE" });
  expect(global.fetch).toHaveBeenCalledTimes(2);
});

test("login and bill uploads are repeated", async () => {
  global.fetch.mockImplementationOnce(blocked).mockResolvedValueOnce(reply(200, { ok: 1 }));
  expect(await run("/auth/login", { method: "POST", json: {}, repeatable: true })).toEqual({ data: { ok: 1 } });
});

test("real errors from the app are shown straight away", async () => {
  global.fetch.mockResolvedValue(reply(502, { message: "Bad PDF" }));
  expect(await run("/upload-bill", { method: "POST", repeatable: true })).toEqual({ error: "Bad PDF" });
  expect(global.fetch).toHaveBeenCalledTimes(1);
});
