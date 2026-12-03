import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { useFullscreen } from "./useFullscreen";

afterEach(() => vi.restoreAllMocks());

// Native entry is asynchronous. Closing the overlay before it completes must
// still leave the browser window in its normal state, including on unmount.
describe("useFullscreen", () => {
  it.each(["close", "unmount"])(
    "exits native fullscreen when pending entry completes after %s",
    async (action) => {
      let finishEntry = () => {};
      const pending = new Promise<void>((resolve) => {
        finishEntry = resolve;
      });
      Object.defineProperty(document.documentElement, "requestFullscreen", {
        configurable: true,
        value: vi.fn(() => pending),
      });
      const exit = vi.fn().mockResolvedValue(undefined);
      Object.defineProperty(document, "exitFullscreen", {
        configurable: true,
        value: exit,
      });
      let fullscreenElement: Element | null = null;
      Object.defineProperty(document, "fullscreenElement", {
        configurable: true,
        get: () => fullscreenElement,
      });
      const { result, unmount } = renderHook(() => useFullscreen());
      act(() => result.current.enter());
      if (action === "close") act(() => result.current.exit());
      else unmount();
      expect(exit).not.toHaveBeenCalled();

      fullscreenElement = document.documentElement;
      await act(async () => {
        finishEntry();
        await pending;
      });
      expect(exit).toHaveBeenCalledOnce();
    },
  );
});
