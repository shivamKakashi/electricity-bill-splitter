import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { request } from "../api";
import UploadBill from "./UploadBill";

jest.mock("../api", () => ({ request: jest.fn() }));

const sentProvider = async (saved) => {
  localStorage.clear();
  if (saved !== null) localStorage.setItem("provider", saved);
  request.mockReset();
  request.mockImplementation(async (path) =>
    path === "/providers"
      ? { providers: ["gemini", "groq", "claude"].map((id) => ({ id, label: id, available: true })) }
      : {}
  );

  const { container, unmount } = render(<UploadBill onRead={() => {}} />);
  await screen.findByRole("option", { name: "groq" });
  userEvent.upload(
    container.querySelector("input[type=file]"),
    new File(["%PDF"], "bill.pdf", { type: "application/pdf" })
  );
  userEvent.click(screen.getByRole("button", { name: "Read bill" }));
  await waitFor(() => expect(request).toHaveBeenCalledWith("/upload-bill", expect.anything()));
  await screen.findByRole("button", { name: "Read bill" });

  const call = request.mock.calls.find(([path]) => path === "/upload-bill");
  unmount();
  return call[1].body.get("provider");
};

test.each([
  [null, "auto"],
  ["auto", "auto"],
  ["groq", "groq"],
  ["\"auto\"", "auto"], // saved by the first version of the site
  ["\"groq\"", "groq"],
  ["something-old", "auto"],
])("saved provider %s is sent as %s", async (saved, expected) => {
  expect(await sentProvider(saved)).toBe(expected);
});
