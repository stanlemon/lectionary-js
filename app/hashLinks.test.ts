import { followHashLinks } from "./hashLinks";

describe("followHashLinks", () => {
  afterEach(() => window.history.replaceState(null, "", "/"));

  it("opens an old address at its path", () => {
    window.history.replaceState(null, "", "/#/2026/12/20/");
    followHashLinks();
    expect(window.location.pathname).toBe("/2026/12/20/");
    expect(window.location.hash).toBe("");
  });

  it.each(["/#//2026/12/20/", "/#/\\2026/12/20/"])(
    "keeps %s on this site",
    (address) => {
      window.history.replaceState(null, "", address);
      followHashLinks();
      expect(window.location.pathname).toBe("/2026/12/20/");
    }
  );

  it("follows an old address after loading, and leaves other hashes", () => {
    followHashLinks();
    window.history.replaceState(null, "", "/2026/12/#/church-year/2026/12/20/");
    window.dispatchEvent(new HashChangeEvent("hashchange"));
    expect(window.location.pathname).toBe("/church-year/2026/12/20/");

    window.history.replaceState(null, "", "/2026/12/#main");
    window.dispatchEvent(new HashChangeEvent("hashchange"));
    expect(window.location.hash).toBe("#main");
  });
});
