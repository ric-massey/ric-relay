/* Catacombs, the page: Your site account on the game's own page (account.js does the work): the sign-in scraps and pages.
   One of the page's scripts, loaded in order by index.html; they share one scope, so a name made in
   one is seen by the rest (page/README.md). */
"use strict";
if (!view) throw new Error("Catacombs needs WebGL"); // world.js found none and stopped the page
/* ---- your account (Ric, 2026-12-11: "There also should be a login button on the main screen it should match the other
   buttons and there needs to be a login page", his choices from the mockup docs/mockups/catacombs/signin-scraps.html:
   the title's fourth scrap says Sign in, or your name once you are, and opens the same page; the page signs in, makes an
   account, sends a forgotten password's link; then "make sure they know it makes an account for Ricmassey.com").
   account.js does the talking; this is only the page. Settings' Account row opens it too. ---- */
const ACCT = {
  in: {
    h: "Sign in",
    s: "With your ricmassey.com account: the same one for the whole site. It keeps your settings, and any crown you carry out.",
    lines: [
      ["Email", "email", "email", "you@example.com"],
      ["Password", "password", "current-password", ""]
    ],
    go: "Sign in →",
    also: [
      ["make", "Make an account"],
      ["forgot", "Forgot your password?"]
    ]
  },
  make: {
    h: "Make an account",
    s: "This makes an account on ricmassey.com, the site Catacombs is part of, so it works across the whole site. It is free, and here it keeps your settings and prizes. We send one email, to check it is yours.",
    lines: [
      ["Your name", "text", "nickname", "what to call you"],
      ["Email", "email", "email", "you@example.com"],
      ["Password", "password", "new-password", "eight letters or more"]
    ],
    go: "Make it →",
    also: [["in", "I have one: sign in"]]
  },
  forgot: {
    h: "Forgot your password",
    s: "We'll email you a link to choose a new password for your ricmassey.com account.",
    lines: [["Email", "email", "email", "you@example.com"]],
    go: "Send the link →",
    also: [["in", "Back to signing in"]]
  },
  newpw: {
    h: "Choose a new password",
    s: "For your ricmassey.com account. You're signed in once it's kept.",
    lines: [["Password", "password", "new-password", "eight letters or more"]],
    go: "Keep it →",
    also: []
  },
  out: {
    h: "",
    s: "Your settings and prizes are kept on your ricmassey.com account, on any computer or phone you sign in on.",
    lines: [],
    go: "Sign out",
    also: []
  }
};
let acctAt = "in",
  acctFrom = "title";
const acctName = () => {
  const A = self.CatacombsAccount;
  return (A && A.name) || you || "you";
};
function acctSay(t, good) {
  $("manote").textContent = t || "";
  $("manote").classList.toggle("ok", !!good);
}
function acctOpen(k, from) {
  const A = self.CatacombsAccount;
  if (!A) return;
  if (from) acctFrom = from;
  acctAt = k;
  const P = ACCT[k];
  $("mah").textContent = k === "out" ? `Signed in as ${acctName()}` : P.h;
  $("mas").textContent = P.s;
  acctSay("");
  $("malines").replaceChildren(
    ...P.lines.map(([label, type, ac, ph], i) => {
      const d = document.createElement("div"),
        l = document.createElement("label"),
        f = document.createElement("input");
      d.className = "line";
      l.className = "k";
      l.htmlFor = f.id = "maf" + i;
      l.textContent = label;
      Object.assign(f, { type, autocomplete: ac, placeholder: ph, maxLength: type === "text" ? 40 : 200 });
      if (type === "email") {
        f.inputMode = "email";
        f.autocapitalize = "off";
        f.spellcheck = false;
      }
      d.append(l, f);
      return d;
    })
  );
  $("magol").textContent = P.go;
  $("mago").removeAttribute("aria-busy");
  $("maalso").replaceChildren(
    ...P.also.map(([to, t]) => {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = t;
      b.onclick = () => acctOpen(to);
      return b;
    })
  );
  if (state !== "multi") go("multi");
  mview = "acct";
  if (net && net.look) net.look(false);
  showPage("acct");
  const f = $("malines").querySelector("input");
  (f && matchMedia("(pointer:fine)").matches ? f : $("mago")).focus({ preventScroll: true });
}
function acctBack() {
  if (acctFrom === "menu") {
    tab(false);
    go("menu");
    focusPage();
  } else {
    go("title");
    $("tacct").focus({ preventScroll: true });
  }
}
/* the title's fourth scrap: "Sign in", or your name once you are */
function paintTAcct() {
  const A = self.CatacombsAccount,
    w = $("tacctw");
  if (!A) {
    $("tacct").hidden = true;
    return;
  }
  w.replaceChildren();
  const n = acctName();
  if (A.signedIn) {
    const a = document.createElement("span"),
      b = document.createElement("span");
    a.className = "who";
    a.textContent = n;
    b.className = "sm";
    b.textContent = "signed in · your settings and prizes are kept";
    w.append(a, b);
    $("tacct").setAttribute("aria-label", `Signed in as ${n}. Your account`);
  } else {
    const a = document.createElement("span");
    a.className = "lbl";
    a.textContent = "Sign in";
    w.append(a);
    $("tacct").setAttribute("aria-label", "Sign in");
  }
}
$("tacct").onclick = () => acctOpen(self.CatacombsAccount && self.CatacombsAccount.signedIn ? "out" : "in", "title");
$("maback").onclick = acctBack;
addEventListener("catacombs:signin", () => acctOpen("in", "menu"));
addEventListener("catacombs:account", paintTAcct);
/* the big scrap: everything filled in, or it says which line wants something; then the account service */
$("macard").addEventListener("submit", async e => {
  e.preventDefault();
  const A = self.CatacombsAccount;
  if (!A || $("mago").getAttribute("aria-busy") === "true") return;
  const fs = [...$("malines").querySelectorAll("input")],
    v = i => (fs[i] ? fs[i].value : "");
  const empty = fs.find(i => !i.value.trim());
  if (empty) {
    acctSay(`${$("malines").querySelector(`label[for=${empty.id}]`).textContent} is empty.`);
    empty.focus();
    return;
  }
  const mail = fs.find(i => i.type === "email");
  if (mail && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(mail.value.trim())) {
    acctSay("That email doesn't look right.");
    mail.focus();
    return;
  }
  const pw = fs.find(i => i.autocomplete === "new-password");
  if (pw && pw.value.length < 8) {
    acctSay("The password needs eight letters or more.");
    pw.focus();
    return;
  }
  const k = acctAt;
  $("mago").setAttribute("aria-busy", "true");
  acctSay("");
  try {
    if (k === "in") {
      await A.signIn(v(0), v(1));
      acctBack();
    } else if (k === "make") {
      if ((await A.signUp(v(0), v(1), v(2))) === "in") {
        acctOpen("out");
        acctSay("Your ricmassey.com account is made, and you're signed in.", true);
      } else {
        fs.forEach(f => {
          if (f.type === "password") f.value = "";
        });
        acctSay(
          "Check your email: there is a link in it to finish your ricmassey.com account. It brings you back here, signed in.",
          true
        );
      }
    } else if (k === "forgot") {
      await A.recover(v(0));
      acctSay(
        "If that email has a ricmassey.com account, the link is on its way. It brings you back here to choose a new password.",
        true
      );
    } else if (k === "newpw") {
      await A.newPassword(v(0));
      acctOpen("out");
      acctSay("Your new password is kept. You're signed in.", true);
    } else if (k === "out") {
      await A.signOut();
      acctBack();
    }
  } catch (err) {
    acctSay((err && err.message) || "That didn't work. Try again in a minute.");
  } finally {
    $("mago").removeAttribute("aria-busy");
  }
});
/* coming back from an email's link (account.js `landed`): finishing an account, a new password, or a link run out */
if (self.CatacombsAccount)
  self.CatacombsAccount.landed()
    .then(l => {
      if (!l) return;
      if (l.type === "recovery") acctOpen("newpw", "title");
      else if (l.type === "signup") {
        acctOpen("out", "title");
        acctSay("Your ricmassey.com account is ready, and you're signed in.", true);
      } else {
        acctOpen("in", "title");
        acctSay(l.why);
      }
    })
    .catch(() => {});
paintTAcct();
if (self.CatacombsScraps) for (const el of document.querySelectorAll("#title .scrap,#multi .scrap")) Scr.lay(el);
if (net && net.peek) net.peek(); // the title says who is down there from its first paint
$("tset").onclick = () => {
  tab(false);
  go("menu");
  focusPage();
};
$("tctl").onclick = () => {
  tab(true);
  go("menu");
  focusPage();
};
$("pset").onclick = () => {
  tab(false);
  focusPage();
};
$("pctl").onclick = () => {
  tab(true);
  focusPage();
};
/* on a phone the page replaces the menu, so the focus goes to its way back rather than to a button that has gone */
const focusPage = () => {
  if (narrow()) {
    const b = $("pback");
    b.textContent = state === "menu" ? "\u2190 Back" : "\u2190 Menu";
    if (b.focus) b.focus();
  }
};
$("res").onclick = () => go(state === "menu" ? "title" : "play");
const giveUp = () =>
  cut(() => {
    if (!world.me.out) act("up", ["quit"]);
    if (!(net && net.role)) world.take();
    go("title");
  });
$("quit").onclick = () => askLeave(giveUp) || giveUp(); // the host is asked whether to save first (servers.js)
