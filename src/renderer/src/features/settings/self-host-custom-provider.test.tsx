// Self-hosted fork: OpenCode is removed, so Pi runs custom endpoints and the Custom provider page downloads Pi,
// turns it on, and offers Add once Pi is ready.
import type { ProviderRuntimeStatus } from "@openbot/contracts/ipc";
import type { ProviderPickerOption } from "@openbot/ui/components/ProviderPicker";
import { ProviderSettingsPage } from "@openbot/ui/features/settings/ProviderSettingsPage";
import { fireEvent, render, screen } from "@solidjs/testing-library";
import { expect, it, vi } from "vitest";

const runtime = (phase: ProviderRuntimeStatus["phase"]): ProviderRuntimeStatus => ({
  phase,
  progress: null,
  message: null,
  version: phase === "ready" ? "1.1.0" : null,
});

function openCustomPage(pi: Partial<ProviderPickerOption>) {
  const props = {
    options: [{ id: "pi", name: "Pi", state: "not-started", ...pi } satisfies ProviderPickerOption],
    onAddCustomProvider: vi.fn(),
    onDownloadProvider: vi.fn(),
    onSetProviderOn: vi.fn(),
  };
  render(() => <ProviderSettingsPage {...props} />);
  const [row] = screen.getAllByRole("button", { name: "Open Custom provider" });
  if (!row) throw new Error("The Custom provider row is missing.");
  fireEvent.click(row);
  return props;
}

it("offers to download Pi when it is missing, also on a host without the harness choice", async () => {
  const props = openCustomPage({ state: "not-installed", runtimeStatus: runtime("not-downloaded") });
  fireEvent.click(await screen.findByRole("button", { name: "Download Pi" }));
  expect(props.onDownloadProvider).toHaveBeenCalledWith("pi");
  expect(screen.queryByRole("button", { name: "Add custom provider" })).toBeNull();
});

it("offers to turn Pi on when it is off", async () => {
  const props = openCustomPage({ off: true, runtimeStatus: runtime("ready") });
  fireEvent.click(await screen.findByRole("button", { name: "Use Pi in OpenBot" }));
  expect(props.onSetProviderOn).toHaveBeenCalledWith("pi", true);
});

it("lets you add an endpoint once Pi is ready", async () => {
  const props = openCustomPage({ state: "available", runtimeStatus: runtime("ready") });
  const add = await screen.findByRole("button", { name: "Add custom provider" });
  expect(add instanceof HTMLButtonElement && !add.disabled).toBe(true);
  fireEvent.click(add);
  expect(props.onAddCustomProvider).toHaveBeenCalledOnce();
});
