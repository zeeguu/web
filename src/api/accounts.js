import { Zeeguu_API } from "./classDef";
import { getPlatform } from "../utils/misc/browserDetection";
import qs from "qs";

Zeeguu_API.prototype.isValidSession = function (onSuccess, onError) {
  this._getPlainText("validate", onSuccess, onError);
};

Zeeguu_API.prototype.validateInviteCode = function (invite_code, onSuccess, onError) {
  fetch(`${this.baseAPIurl}/validate_invite_code/${encodeURIComponent(invite_code)}`)
    .then((response) => {
      if (response.ok) {
        response.json().then((data) => onSuccess(data.name));
      } else {
        onError();
      }
    })
    .catch(() => onError());
};

Zeeguu_API.prototype.addUser = function (invite_code, password, userInfo, onSuccess, onError) {
  let url = this.baseAPIurl + `/add_user/${userInfo.email}`;
  return fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: qs.stringify({
      password,
      invite_code,
      username: userInfo.name,
      learned_language: userInfo.learned_language,
      native_language: userInfo.native_language,
      learned_cefr_level: userInfo.learned_cefr_level,
      platform: getPlatform(),
    }),
  })
    .then((response) => {
      if (response.ok) {
        response.text().then((session) => {
          this.setSession(session);
          onSuccess(session);
        });
      } else if (response.status === 400) {
        response.json().then((json) => {
          onError(json.message);
        });
      } else {
        onError("Something went wrong. Try again or contact us.");
      }
    })
    .catch((error) => {
      onError(error.message);
    });
};

Zeeguu_API.prototype.deleteUser = function (onSuccess, onError) {
  this._post("delete_user", "", onSuccess, onError);
};

Zeeguu_API.prototype.addBasicUser = function (invite_code, password, userInfo, onSuccess, onError) {
  let url = this.baseAPIurl + `/add_basic_user/${userInfo.email}`;
  return fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: qs.stringify({ password, invite_code, username: userInfo.name, platform: getPlatform() }),
  })
    .then((response) => {
      if (response.ok) {
        response.text().then((session) => {
          this.setSession(session);
          onSuccess(session);
        });
      } else if (response.status === 400) {
        response.json().then((json) => {
          onError(json.message);
        });
      } else {
        onError("Something went wrong. Try again or contact us.");
      }
    })
    .catch((error) => {
      onError(error.message);
    });
};

Zeeguu_API.prototype.logIn = function (email, password, onError, onSuccess) {
  let url = this.baseAPIurl + `/session/${email}`;
  this.apiLog(`/session/${email}`);

  fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: qs.stringify({ password, platform: getPlatform() }),
  })
    .then((response) => {
      // https://stackoverflow.com/a/45366905/1200070
      response.json().then((data) => {
        if (response.status === 200) {
          console.log("GOT SESSOIN: " + data);
          this.setSession(data.session);
          onSuccess(data.session);
          return;
        }
        onError(data.message);
      });
    })
    .catch((error) => {
      if (!error.response) {
        onError("There seems to be a problem with the server. Please try again later.");
      }
    });
};

Zeeguu_API.prototype.sendCode = function (email, callback, onError) {
  this._post(`send_code/${email}`, "", callback, onError);
};

Zeeguu_API.prototype.resetPassword = function (email, code, newPass, callback, onError) {
  this._post(
    `reset_password/${email}`,
    `code=${encodeURIComponent(code)}&password=${encodeURIComponent(newPass)}`,
    callback,
    onError,
  );
};

Zeeguu_API.prototype.addAnonUser = function (
  uuid,
  password,
  invite_code,
  languagePrefs,
  onSuccess,
  onError,
  turnstileToken = null,
) {
  let url = this.baseAPIurl + `/add_anon_user`;
  let body = qs.stringify({ uuid, password, platform: getPlatform() });

  if (invite_code) {
    body += `&invite_code=${encodeURIComponent(invite_code)}`;
  }
  if (languagePrefs?.learned_language) {
    body += `&learned_language_code=${languagePrefs.learned_language}`;
  }
  if (languagePrefs?.native_language) {
    body += `&native_language_code=${languagePrefs.native_language}`;
  }
  if (languagePrefs?.learned_cefr_level) {
    body += `&learned_cefr_level=${languagePrefs.learned_cefr_level}`;
  }
  if (turnstileToken) {
    body += `&turnstile_token=${encodeURIComponent(turnstileToken)}`;
  }

  return fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: body,
  })
    .then((response) => {
      if (response.ok) {
        response.text().then((session) => {
          this.setSession(session);
          onSuccess(session);
        });
      } else {
        response
          .json()
          .then((json) => {
            onError(json?.message || "Something went wrong. Try again or contact us.");
          })
          .catch(() => {
            onError("Something went wrong. Try again or contact us.");
          });
      }
    })
    .catch((error) => {
      onError(error.message);
    });
};

Zeeguu_API.prototype.logInAnon = function (uuid, password, onSuccess, onError) {
  let url = this.baseAPIurl + `/get_anon_session/${uuid}`;
  this.apiLog(`/get_anon_session/${uuid}`);

  fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: qs.stringify({ password, platform: getPlatform() }),
  })
    .then((response) => {
      if (response.ok) {
        response.text().then((session) => {
          this.setSession(session);
          onSuccess(session);
        });
      } else {
        onError("Invalid credentials");
      }
    })
    .catch((error) => {
      onError(error.message);
    });
};

Zeeguu_API.prototype.confirmEmail = function (code, onSuccess, onError) {
  this._post("confirm_email", `code=${encodeURIComponent(code)}`, onSuccess, onError);
};

Zeeguu_API.prototype.resendVerificationCode = function (onSuccess, onError) {
  this._post("resend_verification_code", "", onSuccess, onError);
};

// Changing a logged-in user's email: a code goes to the new address, and the
// password is asked for on both steps (see the API's _email_change_error).
Zeeguu_API.prototype.requestEmailChange = function (newEmail, password, onSuccess, onError) {
  this._post("request_email_change", qs.stringify({ new_email: newEmail, password }), onSuccess, onError);
};

Zeeguu_API.prototype.confirmEmailChange = function (newEmail, password, code, onSuccess, onError) {
  this._post("confirm_email_change", qs.stringify({ new_email: newEmail, password, code }), onSuccess, onError);
};

Zeeguu_API.prototype.requestEmailVerification = function (email, onSuccess, onError) {
  this._post("request_email_verification", qs.stringify({ email }), onSuccess, onError);
};

Zeeguu_API.prototype.completeAccountUpgrade = function (email, code, password, onSuccess, onError) {
  this._post("complete_account_upgrade", qs.stringify({ email, code, password }), onSuccess, onError);
};

Zeeguu_API.prototype.changePassword = function (currentPassword, newPassword, onSuccess, onError) {
  this._post(
    "change_password",
    qs.stringify({ current_password: currentPassword, new_password: newPassword }),
    onSuccess,
    onError,
  );
};
