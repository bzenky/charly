import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchGitHubAvatar, parseGitHubUsername } from "@/lib/ascii/github-avatar";

describe("parseGitHubUsername", () => {
  it.each([
    ["octocat", "octocat"],
    ["  @octocat ", "octocat"],
    ["https://github.com/octo-cat", "octo-cat"],
    ["github.com/octocat?tab=repositories", "octocat"],
  ])("accepts %j", (input, expected) => {
    expect(parseGitHubUsername(input)).toBe(expected);
  });

  it.each(["", "-octocat", "octocat-", "octo--cat", "octo cat", "a".repeat(40), "../etc"])(
    "rejects %j",
    (input) => {
      expect(parseGitHubUsername(input)).toBeNull();
    },
  );
});

describe("fetchGitHubAvatar", () => {
  const png = () => new Response("png", { headers: { "content-type": "image/png" } });
  const fetchMock = vi.fn<typeof fetch>();

  afterEach(() => {
    fetchMock.mockReset();
    vi.unstubAllGlobals();
  });

  function stubFetch(...responses: Array<Response | Error>) {
    for (const response of responses) {
      if (response instanceof Error) {
        fetchMock.mockRejectedValueOnce(response);
      } else {
        fetchMock.mockResolvedValueOnce(response);
      }
    }

    vi.stubGlobal("fetch", fetchMock);
  }

  it("downloads the API's avatar URL and names the file after the canonical login", async () => {
    stubFetch(
      Response.json({
        login: "Octocat",
        avatar_url: "https://avatars.githubusercontent.com/u/583231?v=4",
      }),
      png(),
    );

    const file = await fetchGitHubAvatar("octocat");

    expect(fetchMock.mock.calls[1][0]).toBe("https://avatars.githubusercontent.com/u/583231?v=4&s=460");
    expect(file.name).toBe("Octocat.png");
    expect(file.type).toBe("image/png");
  });

  it("reports unknown users instead of loading GitHub's placeholder", async () => {
    stubFetch(new Response(null, { status: 404 }));

    await expect(fetchGitHubAvatar("nobody")).rejects.toThrow('No GitHub user named "nobody".');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("falls back to the avatar host when the API is rate limited", async () => {
    stubFetch(new Response(null, { status: 403 }), png());

    const file = await fetchGitHubAvatar("octocat");

    expect(fetchMock.mock.calls[1][0]).toBe("https://avatars.githubusercontent.com/octocat?s=460");
    expect(file.name).toBe("octocat.png");
  });

  it("ignores avatar URLs that point outside GitHub's avatar host", async () => {
    stubFetch(Response.json({ login: "octocat", avatar_url: "https://evil.example/a.png" }), png());

    await fetchGitHubAvatar("octocat");

    expect(fetchMock.mock.calls[1][0]).toBe("https://avatars.githubusercontent.com/octocat?s=460");
  });

  it("turns network failures into a readable message", async () => {
    stubFetch(new TypeError("Failed to fetch"));

    await expect(fetchGitHubAvatar("octocat")).rejects.toThrow("Could not reach GitHub.");
  });
});
