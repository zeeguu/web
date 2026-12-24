import { Zeeguu_API } from "./classDef";

function buildOAuthQuery(rawSearch, session) {
  const params = new URLSearchParams(rawSearch);
  // Never let an untrusted query parameter override the logged-in session.
  params.delete("session");
  params.set("session", session);
  return params.toString();
}

Zeeguu_API.prototype.getOAuthAuthorizeInfo = async function (rawSearch) {
  const qs = buildOAuthQuery(rawSearch, this.session);
  const response = await fetch(`${this.baseAPIurl}/oauth/authorize_info?${qs}`, {
    method: "GET",
    headers: { Accept: "application/json" },
  });
  const data = await response.json().catch(() => ({}));
  return { status: response.status, data };
};

Zeeguu_API.prototype.submitOAuthDecision = async function (rawSearch, decision) {
  const qs = buildOAuthQuery(rawSearch, this.session);
  const response = await fetch(`${this.baseAPIurl}/oauth/authorize?${qs}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({ decision }),
  });
  const data = await response.json().catch(() => ({}));
  return { status: response.status, data };
};
