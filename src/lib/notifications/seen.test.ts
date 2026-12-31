import { describe, expect, it } from "vitest";

import { canonicalNotificationLinkKey, canonicalRoleTitleKey, postingNotificationKeys } from "./seen";

describe("canonicalNotificationLinkKey", () => {
  it("unifies job-boards.greenhouse.io and boards.greenhouse.io and strips tracking params", () => {
    const a = canonicalNotificationLinkKey("https://job-boards.greenhouse.io/mongodb/jobs/12345/?gh_src=abc&utm_source=linkedin");
    const b = canonicalNotificationLinkKey("https://boards.greenhouse.io/mongodb/jobs/12345?utm_medium=email");
    expect(a).toBe("boards.greenhouse.io/mongodb/jobs/12345");
    expect(a).toBe(b);
  });

  it("returns empty string for blank or malformed URLs", () => {
    expect(canonicalNotificationLinkKey("")).toBe("");
    expect(canonicalNotificationLinkKey("not-a-url")).toBe("");
  });
});

describe("canonicalRoleTitleKey", () => {
  it("strips gender tags, location/work-mode suffixes, and punctuation while expanding sr", () => {
    expect(canonicalRoleTitleKey("Senior Solutions Architect (m/f/d) - Remote EMEA")).toBe("senior solutions architect");
    expect(canonicalRoleTitleKey("Sr. Solutions Architect (Remote - EMEA)")).toBe("senior solutions architect");
    expect(canonicalRoleTitleKey("Senior Solutions Architect (all genders)")).toBe("senior solutions architect");
    expect(canonicalRoleTitleKey("Staff Platform Engineer (Hybrid)")).toBe("staff platform engineer");
    expect(canonicalRoleTitleKey("Staff Platform Engineer | Remote / Portugal")).toBe("staff platform engineer");
  });

  it("preserves seniority/level tokens so distinct levels never collide", () => {
    expect(canonicalRoleTitleKey("Solutions Architect")).toBe("solutions architect");
    expect(canonicalRoleTitleKey("Senior Solutions Architect")).toBe("senior solutions architect");
    expect(canonicalRoleTitleKey("Staff Solutions Architect")).toBe("staff solutions architect");
    expect(canonicalRoleTitleKey("Principal Solutions Architect")).toBe("principal solutions architect");
    expect(canonicalRoleTitleKey("Solutions Architect")).not.toBe(canonicalRoleTitleKey("Senior Solutions Architect"));
    expect(canonicalRoleTitleKey("Senior Solutions Architect")).not.toBe(canonicalRoleTitleKey("Staff Solutions Architect"));
  });
});

describe("postingNotificationKeys", () => {
  it("emits matching role keys across multi-city reqs and matching url keys across Greenhouse hosts", () => {
    const a = postingNotificationKeys({
      url: "https://job-boards.greenhouse.io/mongodb/jobs/111?gh_src=x",
      company: "MongoDB Inc.",
      title: "Senior Solutions Architect (Remote - EMEA)",
    });
    const b = postingNotificationKeys({
      url: "https://boards.greenhouse.io/mongodb/jobs/222",
      company: "MongoDB",
      title: "Sr. Solutions Architect (m/f/d) - Lisbon",
    });
    const c = postingNotificationKeys({
      url: "https://boards.greenhouse.io/mongodb/jobs/111",
      company: "MongoDB",
      title: "Solutions Architect",
    });
    expect(a).toHaveLength(2);
    expect(a[0]).toMatch(/^url:[0-9a-f]{64}$/);
    expect(a[1]).toMatch(/^role:[0-9a-f]{64}$/);
    expect(a[1]).toBe(b[1]);
    expect(a[0]).not.toBe(b[0]);
    expect(a[0]).toBe(c[0]);
    expect(a[1]).not.toBe(c[1]);
  });
});
