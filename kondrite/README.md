# KONDRITE

KONDRITE is a dependency-free canvas game for one to five ships. Play co-op
against asteroid waves, fight a no-time-limit Battle Royale inside a closing
wall, run the three-mission Campaign — escort a transport, raid an enemy convoy,
and break a mothership in an all-out fleet war — or take a Survey, alone, of the
endless space all of that happened in. It runs as static HTML, CSS and JavaScript with
no build step.

## Run locally

From the repository root:

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Open `http://127.0.0.1:8000/projects/kondrite/`.

## The menu

**There is one game, and it is Survey.** The front page says so: the survey's own
picture, and one button under it that reads CONTINUE THE SECTOR — with how much
you have logged — or BEGIN THE SURVEY on a first run.

There is deliberately no *start a new one* beside it. A sector is hours, and the
button that throws one away has no business next to the button that resumes it;
the game already has one place where that happens, the reset in SETTINGS, which
arms on the first press and wipes on the second.

And that is nearly all it does — under the button is SETTINGS, and in the corner
are the two switches nobody came here to press. **Six pieces of text on the whole
page**, which is the second thing Ric asked for (*"less words … look like a real
start up page from a professional gaming company"*): the art went full bleed
behind everything instead of sitting in a bordered box in the middle, and two
sentences came off — one about what a station has in it, one about how many
people can play. A front page is not where a game explains itself.

### The front page is a run

The art behind the wordmark is not a picture of the game. It is the game, being
played, by a pilot who wants things — `attract.js`, and it is the only piece of
art in the project that simulates rather than draws. Ric asked for *"the
starting ship flying around shooting astroids with the ocasional star slingshot
or black hole slingshot … maybe passing a station and a few other ships …
maybe getting into the fight"*, and every noun in that is an **event**. A rock
you shoot has to break. A slingshot is a trajectory bent by a mass, and there is
no faking the moment it lets go. A fight has two sides that both decide
something. None of it can be a sine, which is exactly what `menu.js` is for and
why this lives somewhere else: a card diorama is a closed-form function of one
clock with no state to get wrong, and the front page is the opposite promise.

Every constant in it is copied from the game rather than invented. `TURN` is 3.2
because a Kondrite ship turns at 3.2; gravity is `mass / (d² + soft²)` with the
star's own mass and softening; the speed cap, the thrown-boost allowance and its
slow bleed at `COAST_DRAG` are the survey rules verbatim — which is what makes
the slingshot read. You come out of a black hole at better than twice the speed
you went in at and spend the next ten seconds coasting it off, and that is not a
flourish, that is `THROWN_CEILING`. The hulls are the roster's own, drawn by the
same `drawHullArt` that draws yours: the ship on the front page *is* a Skiff.

What stops a simulation being a screensaver is a director. Set pieces come out
of a shuffled bag — a star to whip round, a black hole to whip round, a station
to call at, a fight to join — with rock-breaking in between and traffic crossing
throughout, so every element Ric asked for is guaranteed inside about two
minutes rather than left to dice that might never roll it.

And because none of that is visible in a screenshot, `test/attract.js` flies it
for an hour and asks the questions a person watching would: how long before each
thing turns up, what is the longest the page goes with nothing happening on it,
does a slingshot actually leave faster than it arrived, does the pilot point at
the thing shooting at it, does anybody change sides, does anything leak. Most of
the tuning in that file came out of those numbers rather than out of looking at
it — the pilot used to fly *into* stars, the gun used to fire eight rounds a
second because a recovery was missing, and the page once went twelve seconds
quiet in the middle of a three-ship dogfight.

It flies at **four fifths** of the sector's own speed. Ric: *"if you could slow
it all down like 20%"* — a page read at a glance, with nobody's hands on it,
comes across as frantic at the pace the same ship is flown at in a match. Only
the moving is slowed: the director still deals a set piece on the same wall
clock, so the page is calmer without being emptier.

There was briefly a quieter **SIMULATORS** line under
it, with a solo/multiplayer lane page behind that; Ric took the door off —
*"simulators tab should be inside of the survey game"* — because a machine is
something a **station has**, and a door to one on the front page made it a second
thing the game offers rather than a thing the world contains. Everything else in
here is a machine: an arcade cabinet in a world that has arcade cabinets, played
for a score that never crosses back into the sector, and you find one the way you
find a shop — by flying somewhere that has one.

The lane page went with the door, and it asked *alone or with other people*.
Standing in a room full of cabinets answers that by being a place rather than by
asking, so both answers live in the room now: the cabinets are the solo one, and
**[P] with other people** is the other. The mode cards are still the page behind
that — a row of cards, and pointing at one opens it. The card takes the room the
others give up, the paragraph fades in, and the picture at the top is the mode
*moving*. Those pictures are drawn, not filmed; see `menu.js`.

Multiplayer stops at the count screen first. Escape steps back to the room you
came from, or to the front page if you got here by `O` — the one shortcut kept
on the title, for playing with somebody without first flying to a station.

## The game, and the simulators

| | Players | Rules |
|---|---:|---|
| **Survey** — *the game* | 1 | No edges and no losing. A station of your own in six pieces, each with a clue, endless procedural space, a chart you pin yourself, a thirty-five entry almanac, salvage, a refit and a derelict you fly inside |

And the machines. They are in one place: **the corner of every station and every
inhabited world** — a SIMULATORS tab beside the shop, a room with three cabinets
in it, the attract loop running on each and your best on that machine printed on
the front of it before you press anything. Beside them is the station's own
board, and under them the two doors that used to be on the front page: the people
to play with, and the real board they are on. Walking up to one is something you do in the middle of a run:
the game saves first, the cabinet takes a moment to boot, you play, and you come
back standing at the same dock with the sector where you left it. The sector
carried on without you while you played, which is correct and is said on the way
back in.

### The board on the wall

Beside the machines is a board, and it is **made up** — which is the honest thing
for it to be, because a solo score has nobody to witness it. A dozen names and
scores, generated from the cabinet's own coordinates and whoever holds the sky
over it, and you inserted at your rank among them in your own colour.

It is the sector's own people, and that is not decoration. A Cordon board is a
duty roster — *WARDEN HAKIM*, *LANE 36 · REYES*. A Hallow board is a list of
people older than the lanes — *AELWYN OF THE THIRD ROAD*, *ELDER VARNE*. Morrow
is a ledger, where the house outsells the person — *HOUSE SABATO*,
*COLQUHOUN & SONS*. Pirates are graffiti, and half of them are a threat rather
than a name — *SPLITTOOTH*, *THE LAST WORD*. Walking into a station in somebody
else's space and finding somebody else's people on the machine is most of what
makes a second cabinet worth looking at.

Nothing about it touches a network. It is a pure function of the cabinet and the
sector seed — the same trick the chunks run on — so the same machine shows the
same twelve people for as long as that sector exists, the one next door shows
twelve different ones, and a station that changes hands in the war gets a
different dozen rather than the same twelve wearing new colours. It is never
empty on a first visit, the bottom rung is always beatable on a first go, and
there is always somebody just above you.

The page says **nobody is watching**, once, because a made-up board that did not
admit it would be the one dishonest thing in the game.

### The real one

The other kind is under **[B]** — in the room with the machines, and on the
multiplayer page — and it is witnessed.

Signing in gives **identity, not authority**. This is a static client with no
game server, so a signed-in player can POST any score they like from the
console; an account stops a board being anonymous, it does not stop it being
wrong. What a multiplayer result has that a solo one never can is that somebody
else was there. So:

> A score is not a claim you make about yourself. Every client posts one row per
> player it saw — who it is about, and who says so — and a score counts only
> when two different reporters agree on the same value for the same player in
> the same match.

The counting is a `having count(distinct reporter) >= 2` in Postgres, because a
check the client performs is not a check. It defeats casual forgery outright:
faking a score stops being a line in the console and becomes two real people
agreeing to lie about a game they played, which is a social problem and not one
worth engineering against.

**What it does not stop: a modified host.** The match is host-authoritative —
guests draw whatever wave and scores the host's snapshots say — so two honest
guests each report, truthfully, a number a doctored host fed them, and the
count is satisfied with only one person lying. The reporters are independent
witnesses of what they were shown, not of what happened. Closing that needs an
authority neither client is, which this game does not have; until then a bad
board row is cleared by hand with `admin_clear_scores`. (Bug sweep A5-4,
2026-10-17.)

A local game reports nothing, and neither does an online one with fewer than two
accounts in it — rows nobody can witness would sit in the table forever being
one person's word. A report made with no connection waits in local storage,
survives a closed tab, and goes up on the next one; re-posting is safe by
construction, because the primary key makes a repeat the same row.

One machine is the sector's challenge at a time, the same for everybody, turning
over on the UTC day. A function of the date: no network, nothing to keep in
sync, and a reason to look at a board today rather than remember it from last
week.

None of them keeps anything, and none of them pays anything back into the
sector — the score on the cabinet is the whole of what crosses:

| Simulator | Players | Rules |
|---|---:|---|
| Survival | 1-5 | Co-op asteroid waves, shared lives, optional friendly fire, wrapping arena |
| Battle Royale | 2-5 | Three lives each, two-hit hulls, stationary gravity hazards, closing wall, no time limit |
| Campaign | 1-2 | Three scripted missions, sides instead of a free-for-all, an allied fleet flying with you, a shared reserve of lives |

Battle Royale shows hull strength only for ships controlled on the current device.
First hits stay quiet; losing a life adds a short entry to the feed beneath the
minimap. Battle Royale resolves when one ship remains, no matter how long the
match takes. A winner screen shows kills, deaths, environmental deaths and time
survived for every ship.
Each spawn can take two bullet or asteroid hits before losing a life. The first
hit leaves one hull point and a brief impact shield; suns and black holes remain
immediately lethal.

The shrinking Battle Royale wall deactivates a stationary gravity hazard after
its center is outside the playable arena.

A spawn has three rules and only one of them bends. It is always inside the
current wall, and always outside every live hazard's *pull* — not merely outside
the lethal core, because a ship spawned inside a well is dragged into it while
still invulnerable and dies the moment that runs out. Those two are absolute.
Being clear of asteroids is the third, and when no point satisfies all three the
asteroids are destroyed to make room rather than the ship appearing inside one.
The opening spawn ring is re-checked once hazards and rocks exist, since it is
laid out before there is anything to avoid.

The wall pushes but cannot hold. A bounce returns at least the wall's own
closing speed, so anything the wall overtakes is moved ahead of it instead of
being carried along its face for the rest of the match.
The result screen can immediately replay the same local setup; online, the host
starts the next round for every connected player.

## Campaign

The campaign is three scripted missions, played local — one or two pilots at the
keyboard, no online. It reuses the Battle Royale engine but adds two ideas the
free-for-all modes don't have: a ship has a *side* (yours flies teal, the enemy
red), and a ship has a *kind* — most are fighters, but a transport, a turret and
a mothership are not. Friendly fire is off, so a shot only ever bites the other
side, which is what keeps a crowded battle readable.

You never fly alone. An allied fleet flies with you, and both sides field more
ships than are ever alive at once: a downed fighter is a slot its side refills
from a reserve, so a fifty-ship roster stays a thirty-ship battle and holds frame
rate on a phone. The pilots draw their respawns from one shared pile, the way
co-op Survival does; when it runs out and the last pilot falls, the mission is
lost.

Each mission is a **run of phases** with a shifting objective, not one long
fight:

| # | Mission | The acts |
|--:|---|---|
| 1 | **Convoy** | A transport crosses from one side of the map to a planet on the far side at a steady, unwavering speed — your job is to keep it alive the ~fifty seconds that takes. Three worsening threats travel with it: three waves, an ambush, then a blockade gunship. Reaching the planet is the win; losing the transport is the loss. |
| 2 | **Raid** | Hunt down three fleeing enemy transports and their guards · then ride out the counterattack they scramble in revenge. Lose if every pilot falls. |
| 3 | **Mothership** | Breach the picket line · knock out the hangar bays that keep launching fighters · destroy the three shield generators sealing the core · kill the exposed core, which comes apart in a slow-motion death sequence. An allied flagship pushes in with you and can be lost. |

Every mission is fought across a real battlefield: drifting **asteroids** for
cover and **suns and black holes** whose gravity bends shots and swallows the
careless — placed clear of the ships' starts, the convoy's lane, and the
mothership itself, so a well never does your job for you. The bots fly around
them; so should you.

In a campaign the pilot picks a **difficulty** on the setup screen that sets both
the trigger and how many hits a ship takes. On **Easy** ships take five hits and
the gun **fires continuously** — hold the trigger for a steady stream. **Hard**
(three hits) and **Impossible** (one hit for *everything that flies*, you and the
enemy both) drop back to the three-round burst the free-for-all modes use, so
harder runs ask you to pick every shot as well as survive on less. Difficulty only
ever touches fighters; the transports, the mothership
and its subsystems always keep their own hulls, so a mission is never decided by a
single lucky shot on the objective. Easy is the default — a gentle way in.

Two things make you a commander, not just a pilot. **Squad command** — `1` focus
fire on your target, `2` defend the objective, `3` regroup on you — orders the
whole allied wing at once. And **salvage**: an enemy that dies sometimes leaves a
canister, an ace always does, and flying through one patches your hull, raises a
shield, or loads rapid or heavy rounds. Named **aces** — tougher, near-perfect,
worth the salvage — drop into the harder fights and show up in the kill feed.

The missions climb: Convoy hands a new player three wingmates that screen the
transport and weak opening waves, and Mothership is deliberately hard — the
allied fleet can crack it on a good run, but it is built to want a person tipping
the balance with orders and salvaged guns. A cleared mission offers the next one
straight away (`N`), a retry, or the mission list.

The three missions are **one war, not three loose fights**. A few of your
wingmates fly with callsigns and a forward chevron; the ones who **live** carry
into the next mission by name as veterans, flying a shade sharper. A strong
showing banks a **fleet-strength** rating and a **reserve of extra lives** that
top up the next mission's reinforcements, and the enemy aces you down are tallied
across the campaign. The debrief spells out exactly what you're carrying forward,
and `NEXT`/`RETRY` continue that war while a fresh pick from the mission list
starts a clean one — so winning matters past the result screen. All of it is
campaign-only; Survival and Battle Royale never build a fleet ledger.

## Survey

Survey is the mode with nothing shooting at you. It borrows Battle Royale's
camera-followed view and its gravity wells and drops the wall, the enemies and
the losing. There is no score, no timer and no result screen. The only thing
that accumulates is the almanac.

### It has no edges

Survey does not have an arena. Space is generated in **chunks** as you reach it
and thrown away behind you: what a chunk contains is a pure function of the seed
and the chunk's coordinates, so flying back to somewhere you left an hour ago
finds the same stars where you left them without any of it having been kept.
Nothing is stored for space you have not visited, which is the only way an
endless map costs less than endless memory.

Two consequences shape everything else. Ships never bounce off anything, because
there is nothing to bounce off — the wall code is **skipped**, not moved far
enough away to be unreachable; a `bounds` big enough to look infinite is still a
box. And "percent charted" is meaningless, since every fraction of an infinite
plane is zero, so the player is given a **count of cells** and the three
CARTOGRAPHER entries are thresholds on that count.

Rocks are deliberately *not* part of a chunk. They drift, so a chunk that
regenerated them would snap them back to where they started every time you flew
away and returned; instead a population is kept around the ship and topped up at
the edge of it, the way Battle Royale tops up its field.

### What you are doing

Survey shipped without a goal. It had an almanac — a record of what you happened
to see — and that is not the same as a reason to go anywhere. You could fly for
an hour without the mode ever asking you for anything.

So **your own station is broken**, and it is short of six parts.

There used to be two things sitting a few hundred units off the origin, and a
new player met both in the first minute: a station that worked perfectly from
the first second, and a yard — later a jump gate — that was a hole and wanted
six parts. They have swapped. There is no yard. The parts come home, and what
they repair is the place you live.

A dead station does three things and never a fourth until you bring it
something: it **buys what you are carrying**, it **sells water**, and it
**sells food**. That is the whole of the first minute, and it is why this reads
as two people scraping by rather than as a shop with its buttons greyed out —
somebody in there has a tank and no metal, and you have metal and no water. It
also answers the question the design never answered: *why is the first station
free?* It is not. It is broken, and you are the one fixing it.

Everything else on it is **visible, named, dark, and says what it wants**:

| Part | Where its clue sends you | What it turns back on |
|---|---|---|
| Drive spar | a wreck field — somewhere a lot of ships stopped at once | the hangar: the only berth there is |
| Fusion core | a binary pair, where nothing is ever dark | the bay: a part fitted on the spot at home |
| Ranging lens | a rogue world, with no star to warm it | the market: what the chart is paying |
| Jump coil | wound around a gate | the mouth: every charted station, one dock away |
| Signal beacon | a wreck still calling, long after anyone stopped listening | the index: RECORD names the nearest station you know that sells each part |
| Ablative plate | deep inside the Leviathan, past its sentries | the dry dock: hull repairs |

Six fetches and one payoff is a long way to walk on trust. Six fetches and six
payoffs is a station coming alive around you.

**The pairing changed on 2026-11-13.** The spar used to light the dock, the
coil the hangar and the plate the mouth — the last on the argument that *you
cannot open a hole in space beside an unshielded station*. Ric, asked about a
first errand for each part: *"make them make sense. like jump coil should show
the jumping."* A coil that lit a hangar could not, so three moved: the spar is
a hull's spine and lights the berth, the coil is the jump and lights the mouth,
the plate is plating and lights the dock that mends hulls. Where the parts are
and the order they come in did not move, so the wormhole arrives fourth and
the Leviathan's prize is the dock that repairs what the Leviathan did.

**And each part has one errand** (`LESSONS`, `game/factions.js`) — WORLD-IDEAS.md,
Ric: *"you get one part it teaches you something like how the wormhole works."*
When a part goes in, the notification names the room and the one thing to go
and do with it; the missions page keeps that line, marked ▸, until it is done
— whole station or not.

| Part | Its errand | Ticked by |
|---|---|---|
| Drive spar | open SHIPS | opening the hangar |
| Fusion core | fit a part here | fitting one |
| Ranging lens | find JOBS at another dock | taking a job |
| Jump coil | open WORMHOLE and jump | the mouth's own jump |
| Signal beacon | open COMMS | opening the page — the station sends its first message when the beacon is lit |
| Ablative plate | dock here and repair your hull | a repair |

Nothing is locked behind one and nothing pays for one. Each is ticked in the
function that does the thing, never by a clock, and only once its part is
home. `test/lessons.js` holds the pairing, the errands and the tick.

**A missing tab teaches nothing; a dark one teaches everything.** Take the dark
rows away and the place is a shop with two items and no reason to leave. And
nothing is actually unavailable: other stations work, and you can fly to one and
buy the normal things. What you cannot do there is jump, and what you cannot do
there is change ship. So the argument for fixing your own is **nearest → unique
→ hub**, in that order, and only the last of the three is a power rather than a
convenience.

Each part is placed the way a landmark is — its own bearing, its own distance —
and **brings its own scenery with it**, so the clue is a promise the generator
keeps rather than flavour text laid over whatever the chunk happened to roll. The
distances interleave with the landmark ladder, so filling the manifest walks you
past most of the almanac on the way out.

Nothing hands you a position. The clue says what kind of place to look for, the
HUD carries a bearing and a range band, and the rest is flying. Parts do not go
in the hold, cannot be sold, and are not dropped when your hull goes — the
manifest is the spine of the mode, and a part lost in deep space would be a run
you could not finish.

**And for the first few parts, it says so across the top of the screen.** Ric
watched somebody play cold on 2026-11-12: they enjoyed it, left when something
else came up, and the first few minutes were what he wanted changed — *"for the
first few parts it needs to be a banner on the top saying to go get a part."*

There was a band up there once and it came off for a good reason: it answered a
question nobody asks twice, every frame, forever, and it was the busiest thing
on the HUD. What replaced it was a notification, which is right for *water low*
and no use at all to somebody who looks up thirty seconds later having forgotten
what they were flying towards.

So the band is back as a banner that **retires**. Two rows in the gap between
the cash column and the chart — what to do, and which of the six parts this is
with the kind of place to look in — and it is gone for good once three parts are
home, which is one fetch, one sale and one return: the loop learned. It states
`st.objective` and nothing of its own, so there is still exactly one thing in
the mode that knows what you are doing. On the way out it says where the
manifest went (the inventory page), the way the low-tank warning teaches its
triangle and then leaves you the triangle. `bannerWanted` in `game/factions.js`
owns the rule, `drawObjectiveBanner` in `survey-hud/panel.js` draws it, and
`test/survey.js` §15b holds both halves — that it is there cold, and that it
leaves.

### The living world

The sector runs a political simulation on top of the war — LIVING-WORLD.md, first
version, 2026-09-24. Three powers with needs and tempers rolled from the seed take one of
five actions a minute when the numbers say to: trade, settle sky, raid, invade, make
peace. Everything that matters is written down with who, whom, where and how much it
mattered, and the news is those events framed by whoever is telling them. You are in
the same record: kills, deliveries into a shortage, rescues, and the ground you watched
change hands.

It is shown before it is said. In flight, one strip under the minimap: three flags,
how much fight each has, a red tie between the two at war, and a second colour inside
a flag's square if the province you are in is contested. Tap it, or press N, and the
**SECTOR** page opens — its own tab beside RECORD: **THE SECTOR** is three tiles of
bars and a triangle of who feels what about whom, **HISTORY** is a glyph and one line
each, **BOUNTIES** is a name, a flag and a figure. Raids, captures, reliefs, causes
and secessions go on the chart where they happened. When you dock, you hear the sector's
headline once, the way that station's owner would put it. A scan return in trouble
wears an amber triangle; one making trouble wears a red strike.

The first expansion (§28) is in, and every piece of it is a number that moves a number
that was already there:

- **Leaders.** Each power has one — a name, a title, and two traits, `hawk` and `open`,
  that pull the power's temper. Popularity follows the numbers; an election comes every
  forty-five turns and the challenger is rolled *against the problems of the day* (a
  war going badly gets a dove); a leader whose power is collapsing under them falls.
  The board's LEADER row is the name and a popularity bar.
- **Laws.** Three switches, each felt somewhere else in the game: **privateers** make
  raiders three times as common in that power's sky and its heartland no longer clean;
  **borders** closed is a tariff at its stations (you are paid 12% less) and no trade
  deals across it; **conscription** grows the fleet every turn and eats the calm. A
  leader changes the one law they feel most strongly about, then waits. The LAWS row is
  three glyphs, lit or ghosted.
- **The people.** Civil war is not a feature, on Ric's rule: nothing in the code decides
  one happens. Each province has a loyalty that rests at contented and moves only with
  what happens to it — raided undefended, drafted, starved, stuck on a front, its
  government falling apart; or defended, a raider shot down over it, a shortage broken.
  Neighbours talk. Under the line and with no guns over it, a province stops paying its
  owner. Neighbours that stop together are one cause with a name. A hawk sends the
  fleet; a dove lifts the law. A cause nobody brings back for forty turns holds its own
  sky as a fourth flag, which trades, fights and can be taken back like any other.
  Twenty seeds over twenty hours of play each: one seceded.
- **Bounties.** A raider that gets away from you in somebody's sky gets a price on its
  name from whoever holds that sky. It is the same name the grudge carries, so the ship
  that comes back to find you is the ship that is wanted. Paid on the kill.

`test/living.js` runs a sector without a player for four hundred turns and holds the
result to the brief, §28 included.

### Jobs

`game/jobs.js`, `survey-hud/jobs.js`. Built 2026-11-13 as deliveries on every
dock, and rebuilt 2026-11-30. Ric: *"i wish there werent as many jobs … or they
find them at other stations and the jobs page needs more work"*, and shown more
kinds: *"those are all really good jobs. but you cant get them everywhere"* and
*"i dont want a main story i want people to do what they want to do"*.

- **Not everywhere.** Home has no board and neither do about four docks in ten.
  A board deals in one kind of work, the same kind every time (`boardKind`, a
  function of where the station is), and shows one or two jobs.
- **Nothing leads anywhere.** No job unlocks another and none is ever required.
  Don't chain them into a story; he turned one down.
- **Every job is something that is really there.** WORLD-IDEAS.md's rule: a job
  has to agree with what is happening and change it. A board with nothing of its
  kind falls back to a delivery, and failing that says "nothing today".

| Board | The job | What makes it real | Done by |
|---|---|---|---|
| Freight office | bring cargo to a dock that is short | the number its price is made of | selling it there |
| Envoy's desk | the same, for a flag that is cold with you | your standing below zero | selling it; pays +30 standing |
| Hunters' hall | kill a boss | the nearest living lair that is not the poster's own | the kill |
| Salvage yard | break a guarded post and open it | a cache nobody has opened; near the Leviathan, its hold | opening it |
| Tow yard | bring a dead hull back | a wreck in a wreck field | docking it at the yard |
| Convoy desk | see a hauler to another dock | a laden hauler outside now | being within 7,000 when it gets in |
| Survey office | log a landmark | one that is not in your book | logging it |

- **A delivery is the ordinary sale.** `sellSome` and `sellHold` call `jobSold`
  and there is no second counter; the bonus is all a job adds. A need that goes
  away lapses the job and pays for what you carried; two hours (120 living
  turns) makes one stale. The other kinds wait until they are done or gone.
- **Taking one puts the place on your chart**, except a scout's landmark: its
  position is what you are paid to find, so the card and the arrow give a
  bearing and a band.
- **A tow's hull is told apart by its id** (`job…`): it rides the same line by
  the same rules as a hull you died in, never enters your hangar, and goes when
  the job does. A pirate can take it, which ends the job.
- **An escort is not in the book**, because a ship is not: closing the tab ends
  it. Its hauler flies to the dock it named (`jobTo`) instead of the neediest.
- Three at once, dropping is free, the arrow follows the oldest once the station
  is whole. Payments are placed by eye and not measured against a clock.
- **The dock remembers** what you did for it: `surv.jobs.done`.

`test/jobs.js` holds all of the above, and the shelves and caches with it.

### Transmissions

WORLD-IDEAS.md §3 asked for a news card at the edge of the flight screen. Ric,
2026-11-13, asked whether that or the living world's wordless strip should
win: *"i was thinking a transmission page for big stuff like close wars and
stuff and people trying to talk to you and you have to go to that page to see
the information."* So **flight stays quiet**, and the news has a page:
`game/comms.js`, `survey-hud/comms.js`, the **COMMS** tab (seven tabs leave no
room for the whole word; the page's title is TRANSMISSIONS).

- **News is the record.** An item is an event in the living world's record,
  worded by `livingLine` — nothing is composed here. It reaches you in flight
  if it is big (importance 0.55 and up) and within 80,000 units, or if it is
  the whole sector's business: a war, a peace, a fall, a secession.
- **Every item says where the ship heard it, and how long ago.** LOCAL SCAN is
  inside your own scan range. UNCONFIRMED is heard at a distance. **Docking
  turns unconfirmed into STATION REPORT**, names the dock, and retells it the
  way that dock's flag tells it; the dock also adds up to four things you
  missed.
- **Messages are one line, one way.** A dock that paid you for a job, or let it
  lapse; a power that put a price on a raider you let go; a pilot you gave
  water to. Nobody waits for a reply and there is nothing to choose — that is
  the part of §3 ("no conversations, hails, dialogue choices") that still
  stands.
- **Flight shows a count and nothing else**: an amber diamond and a number on
  the minimap's "charted" line, which opens the page. Opening the page is what
  reads it; what was unread stays bright while it is up.
- Thirty are kept. A book from before the page existed starts from now rather
  than replaying its history as news.

`test/comms.js` holds it. Not built: a tiny map on an item (it has a range and
a bearing instead), and SEEN BEFORE on a ship you have met.

### Leads

WORLD-IDEAS.md: *"Leave a lead before the opening ends … so completing the
opening leaves them with somewhere they already want to go"*, and *"Exploration
could leave unfinished business."* No lead had been chosen. Ric, 2026-11-14,
shown two, chose both (`game/leads.js`):

| Lead | Given when | Points at |
|---|---|---|
| A TRACKER THAT IS NOT YOURS | the drive spar is picked up, at the wreck field | THE VAULT |
| SOMETHING ANSWERED THE BEACON | the signal beacon is fitted | LAST TRANSMISSION |

- **A lead makes nothing.** It is a pointer at a landmark that already stands
  in the sector. If that landmark is already logged there is no lead.
- **It never hands you a position** — the rule this mode's navigation has not
  broken. It arrives on COMMS as UNCONFIRMED with a bearing from home; the
  missions page lists it under OPEN LEADS with that bearing and a word for how
  far; the chart draws a dashed line from your station along the bearing.
- **How far each one is, is the sector's business.** Landmarks are dealt to the
  ladder's rungs per world: over four seeds the last transmission stood 27,000
  units out in one and six million in another. So neither lead's words claim a
  distance, a lead further than one tank reaches says *past your range*, and
  **once the station is whole the arrow takes the nearest lead a tank can
  reach** — ahead of the book's next landmark, never one you could not come
  back from. The mark-one tractor still has the arrow first.
- Finding the place closes the lead. `test/leads.js` holds all of it.

### Encounters that continue

WORLD-IDEAS.md, "Encounters could continue" (built 2026-11-14; the examples
there were the assistant's, so this is the smallest version that is entirely
read off what ships really do — nothing here was specified by Ric line by
line). A ship you saved had a name and one line that never changed, so the
second meeting was the first again. Now the record keeps going
(`game/sector-places.js`, "the record keeps going"):

- **A saved ship shows you where it trades.** Met again with cargo aboard, the
  dock it is really flying to (`t.mark`) goes on your chart by name and on the
  ship's line on the RECORD page ("→ CASYX"). An empty hold says nothing: no
  errand is invented for it.
- **A lost ship stays lost.** If the freighter carrying the name is destroyed,
  the name is kept, struck through, reported on COMMS, and never adopted by
  another freighter. If the guns were yours the line reads "destroyed by you".
  Nothing schedules this; it happens when the sector kills that hull.
- **A pirate that gets away twice is remembered as having done so** (`runs`),
  on its line and in what is said when it finds you.
- **Still no tally.** WHO KNOWS YOU does not count meetings — the panel's
  rule is that a count would turn the list into a score. `test/encounters.js`
  holds that along with the rest.

Stations already keep their record of you on the JOBS page (units brought
there by you). Not built: a salvage opportunity tied to a ship somebody
abandoned — no ship in the sector is ever abandoned, so there is nothing true
for it to point at yet. `t.killer` is read but nothing sets it, so a lost
ship's line says "lost" and not who did it.



### And then the hours after it

(2026-11-30: the list below called NOT FOR SALE HERE is WHERE THE PARTS ARE now.
Home sells nothing, so it lists every part, opens with the signal beacon, and
names the nearest station you know that sells each one.)

The manifest is the tutorial, and for a long time it was also the whole game —
not because there was nothing else, but because everything else was invisible
from the cockpit. Ric watched people spend ten to fifteen minutes working the
mode out, another fifteen finishing the gate, and then stop. They were not bored
of the sector. They had been told there was nothing left in it.

Four surfaces went quiet at the same moment, and all four are the same mistake:

- **The objective line said so out loud.** It had answered *what am I doing* for
  the whole manifest and then read "THE JUMP GATE IS OPEN — the sector is yours
  to wander", which is a curtain line. It never goes blank now: once the station
  is whole it points at the nearest landmark still missing from the book, with the
  almanac's own note as the clue, and only a complete set of landmarks is
  allowed to say you are finished. The four secret entries keep their redaction
  out here too — the arrow says SOMETHING UNLOGGED and nothing more.
- **That arrow states a band, never a range.** A delivery gets a number because
  you are taking something somewhere; a search gets "a very long way out",
  because a bearing plus an exact distance is a position, and no scan in this
  mode has ever handed one over.
- **The opening stopped teaching.** `OPENING` is the one piece of the mode whose
  job is making you want a thing ninety seconds before you would have found it,
  and every beat in it fired inside the first two minutes. It has a second act
  now, on the same terms — fires once, hangs on a pressure you are already
  under, names no destination: a dry tank a long way out introduces the ice
  melter, flying into lawless space for the first time says what it means, half the
  light drive's price mentions your station's second berth, and docking after the
  last part says that some parts are not sold anywhere near here.
- **Eleven parts could not be met.** The shop will not advertise what it does not
  stock, the workbench (since removed) threw out everything it could not build, and the almanac is a
  record rather than a shop. All three were right, and the result was that
  nothing picked up the job: the best part in every category, plus the two nobody
  sells at all, existed on no page in the game. `surv.seen` — the set whose
  entire purpose is "a thing you know exists and can plan a trip towards" —
  could never be told about them. They are on the missions page now, under NOT
  FOR SALE HERE, each with an address derived from its own `deep` rather than
  hand-written. It is not a shop: no prices, no buttons, nothing on it can be
  acted on from there. It is what the manifest was — a list of things that are
  somewhere else.

The rule underneath all four: there is a difference between *telling* a player
what to do and *showing* them something they cannot have yet. The first two
minutes never instructed anybody, and nobody felt instructed by a tank running
down in a shop that sells water. The hours after the gate work the same way.

### The scan is a scan now

It used to return a compass bearing to the nearest unlogged almanac entry and
print it in the message feed, which is a fine thing to have and a terrible thing
to press a button for: the answer was a number, and nothing on screen ever said
what it was a number about.

It sweeps a radius now and tells you what is inside it — salvage, caches,
stations, gates, components, sentries — each one a tagged echo that sits on the
world and the chart for twenty seconds and then fades. That is something you can
see the result of, and the scanner refit makes the circle bigger, which is
something you can feel.

Direction to the thing you are looking for is not on that key at all. It lives on
the HUD, permanently, next to the clue. A button you have to press to be told
what you are doing is a button doing the interface's job.

### The chart is yours to mark

Endless space has no place names. Nothing out here is called anything and the
chart labels sectors by chunk coordinate, which is not a memory. So you pin it
yourself: six kinds — salvage, cache, station, gate, part, danger — because "I
found something here" and "do not come back here" are different notes, and a
chart covered in identical dots is a chart you stop reading. Pins are drawn on
the flight panel too, and they are kept in the book.

Tapping a pin lifts it. The same gesture marks and unmarks, so there is no eraser
mode to be in.

### It is a world, not a backdrop

Survey shipped as a sector you flew *through*: the only thing that could touch
you was a gravity well, and every planet, wreck and marker was painted on. An
endless sector still felt small, and this is why — nothing in it pushed back.

**A hulk is called a CACHE on screen** (Ric, 2026-09-25), the same word as the
loot caches — he chose to let the two share it. The code, the save and the
tests still say `hulk`, because renaming a field to change a label is how a
save file grows two of everything.

Everything is solid now. Planets, drifting hulks and the Leviathan's plates all
resolve against one collision, and the rule they are drawn by is that **the shape
you can see is the shape that stops you**: the first time a player clips a hull
they could clearly see, they stop trusting every other edge in the sector. A slow
brush is free and only a real impact costs hull, because a world that charges a
hull point for every graze is a world you fly through the middle of.

**And the shape you can see has to be there to see.** A world was drawn as an
outline — an atmosphere ring, the circle, four latitude chords, a name round
the rim, and the inside left as bare starfield. On a small one that passes,
because the whole circle is on screen at once. On a big one it is the whole
bug Ric found by flying into one (2026-11-13): at the distance that lights the
LAND prompt, 189 units above the surface of a 2,601-unit world, the only thing
on screen is a thin stroked arc. Measured: five lit pixels across the middle
row of the canvas. A world is solid, so the inside of that circle is somewhere
you can never be. It is filled now.

Two sides of that rule were found broken on 2026-11-12, when Ric said the
Leviathan's hitbox did not match what he could see and that enemies were
shooting through her.

**The shape you can see.** Measured over a 73,000-point grid, her hull was
honest: nothing was solid without a plate drawn on it. Her four sponsons were
not, because they were the one part of the ship whose *drawing* was guessed
here instead of read from the geometry the builder stamps — an axis-aligned box
per bay, where the leading edges are raked, the box stopped short of the outer
face, and the torn one on a wrecked hull was drawn whole. Up to 175 units of
solid-looking wing with nothing in it. A bay carries its drawn shape as data
now, written beside the walls stamped from the same corners.

**The shape that stops you.** There are two bullet systems: yours sweep through
`solidHit`, which knows every solid thing out here, and everybody else's knew
about rock and nothing else — so every round fired by anything in the sector
passed through every structure in it. They go through the same sweep now. Cover
that works against one gun and not the other is not cover.

Four things were added to have somewhere to go:

- **Wormholes.** Falling into one throws you tens of thousands of units. There is
  nothing to press — the same way there is nothing to press to arrive anywhere
  else out here. A gate's far side is a pure function of the gate, so it is a
  route rather than a random teleport.
- **Guarded caches.** Sealed while anything is standing over them. The guard is
  the point: a cache you can dash past is a pickup with decoration around it.
  Sentries are *posted*, never roaming — Survey's promise was that nothing hunts
  you, and a guard that never leaves its post keeps it.
- **Stations.** Where salvage becomes a better ship. One is planted at the origin
  so the first refit is not a scavenger hunt.
- **The Leviathan.** The eighth landmark, 112,000 units out, and the only one
  with an *inside*. Two flanks of hull discs with the stern quarter left open,
  a bow cap that makes the corridor a dead end rather than a tunnel, and three
  caches down the spine — the deepest worth the other two together.

### Pilots read the wells, and a cloak means you are not there

Ric, 2026-11-29: "the bosses fly into suns and black holes too easily we need
a big upgrade on the ai thats flying the ships". Two things made that so. A
ship's only defence was a push away from any well it was inside, and it was
**switched off** for anything angry, fleeing or hunted — and a boss is always
angry once it has seen you, so no boss ever looked at a well. And a ship's
gravity drift was a velocity its engine could not touch, so anything that
stayed in a reach long enough was pulled in whatever it did.

`wellSense` (pilots.js) replaces the push, in every state. Each pilot works out
its **line** — how close it can go and still climb out, from its own drive —
keeps whatever it wants outside that line (a raider chasing you past a sun
waits at the rim), reads where its momentum is taking it a second to three
ahead, and routes round or climbs out at full burn. The bosses that steer by
velocity (warden, queen) have that velocity bent too, and stop facing you when
a well has them. And the drive pointed against the drift takes it off, so a
well beats a hull only where its pull is more than that hull's drive — the rule
your own ship flies by. Skill is how far ahead it reads and the margin it
leaves: an ace and every boss leave room; a green pilot with its mind on a
fight can still be the accident. **Don't switch it off for fights again** — that
is what the bug was.

**SILENT RUNNING** (the cloak) now hides you from how ships fly, not only from
who is angry: nobody gives way to you or greets you, and the queen's bugs go
back to their rows. You are still solid, so one that flies into you finds out.
While it lasts your hull is a dim, dull yellow (`CLOAK_DIM`, survey-outfit.js)
instead of thinning out, and it warms back to its own colour over the last
second and a half as the warning that it is ending.

### Two inversions

**The chart starts blank.** The minimap every other mode hands you complete is,
here, a record of where you have actually been — objects appear on it only in
cells you have charted.

That record now survives the whole zoom ladder. It was painted by walking the
*window* in 480-unit cells, which grows with the square of the span, and it
gave up past 40,000 of them — about 115,000 units across. The chart zooms to
forty million, so only its closest six steps of fifteen ever drew the wash and
every zoom wide enough to see a run's worth of travel showed none of it (Ric,
2026-11-12: "it needs to look like the mini map in how it shows where they have
been"). Past that ceiling it walks the record instead of the window and buckets
it into blocks of at least three pixels. The minimap never hit the ceiling,
which is why it looked right there and wrong on the full map.

**The station's WORMHOLE page is the map** (Ric, 2026-11-29: *"the wormhole page
should be the map page. with the ability to click any known running station to
teliport to it"*). It is `HUD.drawChart` itself under `chart.mouth`, so it pans,
zooms, pinches and filters like MAP, and everything you have charted is on it.
It differs in four ways: it opens fitted to you and every station you know, every
station is ringed with its distance and cannot be filtered off, a tap on one goes
there (docked only, never the one you are at) and a tap anywhere else does
nothing. There is no arming and no pin tool. It never prints a station's name.
Don't fork it back into a map of its own. A jump asks `stationStands` first: a
station that is gone refuses it and comes off the chart.

**A station stays where you found it** (Ric, 2026-11-29: *"im so tired of stations
disapearing and spawning close by … once a station is found it is there for a long
time"*). They moved because a chunk is rebuilt from its seed each visit, and the
station's roll came after traffic and battles, which roll a different number of
times depending on who holds the sky: every border the war moved re-rolled the
docks behind it. Two things hold them now. Where a station is comes off a stream
of its own and off the sky as the seed made it (`foundStations`), never off the
war; only its flag follows the border. And a station on your chart is built where
the chart says (`foundIn`), so a save keeps its docks through any change to the
generator. An old chart's several marks for one moved station are cut to one on
load (`dropGhostStations`). Don't put anything the war changes back into that roll.
`test/survey.js`, "stations stay put".

**Beginner's territory** (Ric, 2026-11-29: *"lets shrink the begining area to 80k
also realize in 120k is beginer teritory any bosses in there need to be beatable
with the begining ship. some pirates are too strong in that area. dont make them
boring but dont make them to strong either"*). Home's patch of ordinary space had
an edge at 102,000 on the middle bearing; `HOME_PULL` (`survey-world.js`) draws it
in to about 80,000 and leaves it crooked (measured over eight seeds, from 62,000 to
104,000). Inside 120,000, easing off over twenty thousand more, `novice`
(`bosses.js`) is on: pirates' rounds do half to you and come slower, nobody flies a
Vane or a Mote at you, and they come two at most; hunters
a power sends after you come one at a time. A boss whose sky reaches inside
is `young`: same powers, same fight, same pay and part, with far less hull and a
lighter hand. Past it nothing changed. How hard each is was Ric's call (2026-11-30):
a middling simulated pilot beats the warlord always, the warden and the queen over
half the time, the admiral and the corsair seldom; `YOUNG` holds the numbers per
boss. Re-measure before touching it, with a new game for each bout and every other
ship and round taken away: a station's guns spoiled the first measurements.

**A wormhole is called a wormhole.** The sector's own mouths were labelled GATE
on a scan, on the chart, on a pin and on the card that introduces one, while the
one you build at your station was already a wormhole. All four say wormhole now
(Ric, 2026-11-12). The code, the save and the tests still say `gate`, for the
same reason a hulk is still a `hulk`.

**A gravity well is a tool as much as a hazard.** A star is the one place a hull
repairs, so it is a destination rather than only a way to die, and a black hole
is the fastest way across open space if you are willing to fall into one on
purpose. The cores of both still kill; in Survey that costs the climb back out
rather than the run, so the risk stays real without anything ending.

### The almanac

Thirty-five entries. Twenty-two are conditions on telemetry the simulation
already computes every frame; the other thirteen are **places** — landmarks
out in the dark, and one inside a rock. (Recounted 2026-10-29 from `ALMANAC`
in `game/survey-sector.js`; the numbers here had stayed at an earlier
twenty-five.) Every entry has a **picture** — a small vector drawing
of the thing it is asking you to find, which is what makes it a field guide
rather than a checklist: a name tells you what you have not got, a picture tells
you what to go and look for. Two entries keep their picture and lose their name
until found.

The seven landmarks sit at increasing distances from the origin — the graveyard
is a short flight, the supernebula is an expedition, and NODE 01 is out past
anywhere you would reach by accident. That ladder is what endless space is
*for*. Each takes one equal slice of the compass with a little play inside it,
so no seed can put the whole ladder down one corridor.

A **scan pulse** returns a bearing to the nearest landmark you have not logged,
at any range — direction only, never a position. In endless space that is the
whole navigation system: there is always somewhere to go, and no scan ever hands
you the way there.

Configurations that used to be placed by hand — a binary pair, two wells whose
pulls overlap — are now rolled per chunk, roughly one in eight. That is the
endless-space answer to a problem the fixed arena solved by hand: an entry that
needs a configuration cannot depend on a single lucky spot when there is no
single sector, so both are always somewhere ahead of you.

### Find and buy — and what things cost

Every part has at least one way in, and most have exactly one: **buy** it off a
shelf, **find** it in a cache out in the dark, or take it off a **boss**.

**There is no crafting.** It went on 2026-11-30, Ric: *"i think we remove
crafting.. please"*, the workbench page and the CRAFTING tab with it. The bench
made most of a shelf out of rocks, so nobody needed the shelf. Materials are for
selling, for jobs, and (ice) for the melter. The SHIPWRIGHT almanac entry is now
four working parts in four slots. Don't put building back.

**Home sells no parts and other stations sell about two.** Same day: *"your
station doesnt have any parts … most other stations only have like 2 parts. so
you have to go further to get more parts."* `stationParts` (`game/sector.js`) is
a function of where the station is, so a station is known for something and only
the count changes between deliveries. Measured over four seeds, 4,104 stations:
1.9 a shelf; every common part is on one within about 27,000 of home, and
nothing better is nearer than about 64,000. Bad sky stocks one more and leans to
the good end. **The TOW RIG is on every shelf but home's as well**, so a lost
hull can always be fetched. What you already own in an old save stays yours.

**Caches hold no part near home.** Each findable part has a `from`, the distance
from home a cache must be at before it can hold one. Ric: *"mk2 needs to now be
found and should be out far enough for midgame no startgame"*. Danger alone let
any rough patch next door hold one. The tractor ladder:

| rung | how you get one | |
|---|---|---|
| MK1 | given, and bought | the arrow after the gate leads to one, and some shops have them |
| MK2 | found | guarded caches past 160,000; beginner's territory ends at 120,000 |
| MK3 | found, and hard to find | past 320,000, and `rare` |

The WARP TUNER and RUNNING DARK start at 160,000 too. The MK1 reaches about a
third of the MK2 (119 units to 340).

**And the ships were pocket money.** A full skiff hold — 150 units — is worth
about 480 as rock, 1,400 as wreck salvage, 2,060 out of a cache, so the first
four hulls each cost roughly one good trip. The ladder is pushed up on a curve
rather than a multiplier, because the two ends had different problems: about 5x
at the bottom, 1.3x at the top (`28.9 * cost^0.742`). The NEEDLE goes 900 →
4,500 and the TENDER 168,000 → 218,000, and nothing overtakes anything.
(That stood for one day. Once a bought hull could be lost, the rise was halved
to `8.22 * cost^0.825`: NEEDLE 2,200, TENDER 168,000 again. See "What you fly
out in is what you are risking".)

**The sport hulls are a luxury** (2026-11-29, Ric: *"in real life sport ships
are a luxury no?"*). They were the cheapest ships after the free SKIFF, so the
first thing a pilot bought was a racer. They moved to the top band: NEEDLE
2,200 → 62,000, VANE 5,400 → 92,000, MOTE 8,000 → 128,000, below the warp drive.
The first purchase is now a KITE, a LANCE or a HOPPER. The money buys speed
off the line and the long slide, not hold or hull, and because a hull stays
where you die in it, flying one is a rich pilot's bet. **Pirates still fly them,
stolen.** A bot pilot's skill is read off its hull's price, so at the showroom
price every raider would have become an ace. Each sport row keeps its old price
as `street`, which is what `pilotSkill` reads, and pirates fight exactly as
they did. Don't drop `street` to tidy the row.

**What salvage fetches came down about a fifth** at the same time — iron 3 → 2,
alloy 9 → 7, electronics 16 → 13, iridium 22 → 18, core 48 → 38 — so parts,
refits, water and food all got dearer, not only hulls. The cut is even across
sources, so the gap between mining a rock (3.20 → 2.48 a unit) and cracking a
cache (13.75 → 11.00) is exactly where it was: flying somewhere dangerous pays
the same multiple it always did.

### Where it is going: five verbs, four sizes

Not built — the direction, so the next change does not have to rediscover it.
Ric, 2026-11-13, on the five paths of `SURVEY-PLAN.md`: *"in reality they all
work within each other you can be multiple at one time it seems"*, and *"I
think we should have the ability to make your own clan or whatever they are
called as well."* So: pirate, trader, explorer, soldier and salvager are things
you do, not modes, and you can be several at once; **colonizing is the Alone →
Foothold → Crew → Power axis under all of them**, not a sixth path; a faction
of your own is the top of it, built on the living world's fourth flag; and
smuggler, bounty hunter and the like are labels the world gives a mix. The
whole of it is in `SURVEY-PLAN.md`, "Five verbs, four sizes, and a flag of
your own"; the open items are N16 and N17 in TODO.md.

### What you fly out in is what you are risking

Ric, 2026-11-13: *"This is seeming somewhat like an extraction shooter in
space. And I like that. So let's keep it like that."*

**The SKIFF always comes home.** Any other hull stays where you die in it,
with everything that was bolted to it, until you fly back for it or something
else gets there first. Nothing is destroyed by dying: it is on the chart by
name and the arrow leads to it. What it costs is the trip — made in the worst
ship you own, to the place that just killed you in a better one.

It is said five times, because the condition was that it be communicated
"phenomenally clearly": on the hangar page beside the price, the first time
you leave a dock in a bought hull, on the death screen in its own line, by the
objective afterwards, and again by the objective while you are dragging one
home. Hull prices came down to match — a ship you can lose has to be a ship
you can afford to lose.

**And you have to tow it.** Ric, the same day: *"for hull loss you would have
to be able to tow it, which means u need the part for it attatched to your ship
or the ships that can tow others."* Touching your own wreck does nothing —
it is a ship, not a part. Either a TOW RIG is in one of your four slots (800,
on every shelf) or you are flying a hauler, which needs none. Then it comes
onto a line behind you and you are slower, slower to pull away and worse to
turn, by the ratio of the two hulls: a SKIFF dragging a freighter is a long
frightening trip, a hauler bringing a courier home hardly notices. It is yours
again when it is in your own dock, and nowhere else.

And it is a real object out there, not a decoration: rounds stop on it whoever
fired them, nothing flies through it, it is pushed out of rock and worlds and
walls like any other ship, and what it catches on takes speed off your own
drive. Three hits or three hard scrapes and the line parts, leaving the hull
where it hung — as does dying on the way home, which is how two wrecks end
up on the floor with one arrow between them.

And you can let go of it: `T` on a keyboard, a LET GO button under a thumb,
asked twice before anything happens. A hull you cannot drop would decide the
rest of the trip — nothing to run with, and dying as the only way out.

**And how far you can go is drawn on the chart.** One dashed ring round home:
out and back on one tank, in the hull you are flying. The arrow stays inside
it for as long as there is anything inside it to point at — an unlogged
landmark, then a boss's sky — and when there is not, it says the next thing
is past your range. A faster hull or a longer tank moves the line, which makes
range the thing the middle of the game is about, and the light drive
(150,000, and meant to be hours away) the thing that finally breaks it.

### Two kinds of progression

They are deliberately separate, and they pay in different currencies.

**Salvage buys numbers.** Break a rock, strip a hulk, crack a cache, and it goes
in the hold — one number with one cap. Spend it at a station across four tracks
of three tiers: hull plating, drive, cargo hold, scanner. Losing your hull spills
half the hold where you lost it, and it is still lying there when you get back:
Survey has no fail state and inventing one would only punish going and looking,
but a hold you can drop is what gives a long haul home its nerve.

**The almanac buys verbs.** Three things the ship simply could not do, handed
over for looking rather than for money, at six, twelve and eighteen entries:

| Entries | Unlock | What changes |
|---:|---|---|
| 6 | Tractor beam | Salvage comes to you. A pass over a broken rock stops being six manoeuvres |
| 12 | Warp tuning | A gate drops you at the nearest thing you have not logged, which is what puts the far end of the ladder inside an evening |
| 18 | Running dark | Cut the engine and sentries lose you — every cache becomes a choice between shooting in and drifting in cold |

A station shows both tracks side by side even though only one is for sale there.
The player staring at a price list is exactly the player who should be able to
see what *looking* would buy instead.

### The chart and the almanac are pages

Not overlays. They take the whole screen, the world is not drawn behind them,
and they are reached and left the way the title and settings screens are — a map
you read through a half-transparent asteroid field is a map you squint at. The
chart pans and zooms over the infinite lattice, draws the line you actually flew,
labels sectors by chunk coordinate and carries a scale bar; the almanac is a grid
of illustrated cards.

### Starting over

Settings carries **RESET SURVEY**. It wipes the almanac, the chart and the flown
line, the hold, the refit, the station's manifest, every pin, and the record of
which caches and hulks had been worked over — then rolls a new sector and drops
you into it. Preferences are not progress, so the zoom, the keys and the sound
all stay.

It asks twice, with four seconds to answer. This is the only button in the game
that destroys hours of work, there is no undo, and it sits near one that resets
the keyboard — a much smaller thing wearing a much similar word.

The new seed beats a `?seed=` in the address bar as well as the saved one.
Somebody who opened a seeded link and then asked for a new world means it, and
handing back the same sector would look like the button did nothing.

### Seeds and saving

A **seed** makes a sector, so a sector is a place you can go back to and a link
you can send someone: `?seed=1234`. Without one, your sector, the chart you have
made of it and the line you flew are remembered between visits. Both big
structures are run-length encoded and packed rather than written as JSON — a
survey's charted cells are the shape of the path that made them, so long
horizontal runs compress hard — and written both when an entry ticks and every
fifteen seconds of flying.

### Coming back

A survey is kept in one key — the book — and resuming reads it: the sector's
seed, the chart, the almanac, the hold, the refit, the manifest, the pins, and
**where you were**.

That last one is new, and it took something away. Survey used to resume at the
origin whatever you had done, which read as tidy and was in fact the cheapest
ride home in the game: fly to the abyss with a full hold, close the tab, open it
next door to the shop. Coming back where you actually were is what a save is
for, and it makes the light drive and the gates the ways home rather than the
reload. Two places are exempt, and both resume at the origin as every book used
to: a book written while you were dead, and a book from a different seed.

**And the hull you had** (2026-11-29, Ric: "exiting and entering also resets
your health.. it shouldnt"). It was never in the book, so closing the tab was a
free repair. The book keeps it as a share of the hull (`hull`, 0 to 1), written
only beside `at`, so the same two exemptions come back whole, and so does a book
written before that date.

### The door

The game opens on the account question rather than straight into a sector,
because it only has a good answer *beforehand*. Asked after two hours, either
answer is bad news: sign in and there are two surveys to reconcile, stay a guest
and you have already built something one cleared history will take.

**Three ways through it** — **sign in**, **create account** and **play as a
guest** — and a way back to the front page having started nothing. The guest
door was closed for a while, on the argument that the simulators keep
leaderboards, a board needs a name and a guest has none; it reopened on
2026-09-24 because a game that will not start until you have typed an email into
it is a game a lot of people close. A guest plays everything. The trade is on
the button: the survey lives on this device only, and nothing a guest does
reaches a board — `reportMatch` sends nothing without a session, and does not
queue anything to land on whoever signs in next. Choosing guest is remembered
(`kondrite.account.guest`), so the door stops appearing. The door is asked once,
and it stands in front of the game *and* the machines, which is every way into a
match. It is reversible from SETTINGS, under **ACCOUNT**, where SIGN IN and SIGN
OUT sit beside RESET SURVEY — both answer the same question, which is what the
game remembers about you. Signing in clears the guest choice; signing out clears
it too and puts the question back, and leaves a survey already
running alone: you meet the door on the way into the next thing, not in the
middle of the sector you are flying.

### A pilot name, and never an email

An account is an email and a password; a **pilot name** is what everybody else
sees. It is asked for once, just after the account exists, and an account made
before names existed is asked on its next visit — the question is driven by not
having a name, not by having just signed up. Three to sixteen characters,
letters or digits at both ends. An email address can never be one, which is the
point: the address is how you sign in and it never reaches a board.

It is also the name the lobby offers when you go online, so nobody is asked what
to call themselves twice.

### An account, which is required — but a connection, never

Signing in is required to play. **Being online is not**, and the difference is
the whole design.

The requirement is having an account and having signed in **on this device**.
The session lives in local storage, so it is read without a network, and a
cached session plays offline indefinitely — on a plane, in a tunnel, on a train.
An expired token that cannot be refreshed because nothing can be reached is
*not* treated as a refusal: the session stays, and it refreshes when there is a
network again. Only the service actually saying no signs anybody out. Getting
that backwards is the one bug that would turn a sign-in wall into a locked game,
and `test/door.js` holds both halves of it.

And a copy of this game with a blank `config.js` has **no account service, and
therefore no door**. That file's promise is that blank means no accounts and
everything still works; a fork of this repo is a whole game, and a sign-in wall
does not get to revoke that.

Survey saves to this browser either way, and that has not changed. What an
account adds is a *second* copy: the same book in a row of a table, so the
sector charted on the laptop is the sector that opens on the phone, and clearing
site data stops meaning an afternoon is gone.

It is a mirror and never the source. The run reads and writes local storage at
full speed; the account is told afterwards, and the game never waits for a
network to draw a frame. Writes are coalesced — Survey saves every fifteen
seconds and at about thirty events besides, and a row written that often would
spend the free tier's budget on a number that changed by one — so the newest
book goes up at most every twenty-five seconds, plus whenever the tab is hidden,
the player signs out, or the SAVE button is pressed.

Two saves that disagree are never resolved silently. Both sides are somebody's
hours, and the panel says what each one is — sector, cash, catalogue, when and
from what — and lets the player pick.

`cloud.js` talks to Supabase over plain HTTP with no SDK: sign in, refresh, read
a row, write a row is the whole of it, and 120 KB of CDN script to make four
fetches would cost the game its two actual properties — no build step and no
third-party script on the page. `config.js` holds the project URL and the
publishable key; blank there means no accounts, no door, no request is ever
made, and everything else works exactly as before. `supabase/schema.sql` is three tables.
`saves` is private and every policy on it names `auth.uid()`; `profiles` and
`scores` are the boards' half, where everybody reads everybody — the two
postures cannot share a table, which is why they do not. `scores` has no update
and no delete policy at all, and with row-level security on, that absence is
what makes a score something that cannot be walked back. **The file has to be
run once in the Supabase SQL editor**; until it is, the real board reads as
unavailable and reports queue up harmlessly.

The save button is not what keeps a run — autosaving already does that. It is
for the two things autosaving cannot do: send it to the account *now* rather
than at the end of the coalescing window, and say out loud that it worked.

### Where it lives

`index.html` was already 8,000 lines when Survey arrived, and a fourth mode's
interface — a fog chart, an illustrated almanac, contact bearings, a station
screen — was not a small tenant. Three pieces of the mode live outside it now,
each loaded the way `net.js` is:

| Module | What it is | What it needs from the game |
|---|---|---|
| `survey-world.js` | Chunk identity, the danger curve, the region lattice, the Warrens, the made-up boards | `seeded`, the chunk size, and calls that read the run's seed and world |
| `survey-save.js` | The book, and everywhere it is kept | Constants, five content tables, an empty hold |
| `survey-hud/` | The interface, one file per page | The engine's drawing primitives |

Each is a factory handed exactly what it needs, and the list is the point of the
split as much as the file is. A dependency you can read is a dependency you can
argue with — and one of them was a trap the shared closure had been hiding:
`index.html` declares `FACTIONS` six thousand lines *below* the book, which
never mattered while the validator read it at load time out of a shared scope.
Reading it at construction stopped the game booting. The content tables go in as
getters.

The interface was one 8,000-line `survey-hud.js` until 2026-09-24. It is fourteen
files in `survey-hud/` now — `core.js` (palette, pins, the log, type, the page
grid, moving between pages), then `panel`, `panel-strip`, `chart`, `almanac`, `station`,
`workbench`, `ship`, `record`, `jobs`, `comms`, `death-and-lore`, `hangar` and `machines`, which is
last and publishes the global. Like the chapters they share the page's scope
rather than a closure, so the same rules hold, and the smoke test holds the
folder to the page the way it does `game/`. Three of its names carry a prefix
the game's do not — `HUD_CASH`, `hudMoney`, `drawPanelDevices` — because the
game already had a `CASH`, a `money` and a `drawDevices` of its own.

What did **not** move is the runtime: streaming, the ships, the devices, the
flight loop and the state the interface is handed all still live in the game
script, because they are woven through the shared engine that the other three
modes use too. Pulling them out is a different job from moving a pure function.

That script is the files under `game/` since 2026-09-24 — thirty at first, forty once the longest were halved so none is much over 1,500 lines. It was the inline
`<script>` at the foot of `index.html` — twenty-eight thousand lines in one closure
inside one HTML file — and it came out in two steps the same day: first as one file,
byte for byte, then cut into chapters along its own `═══ SECTION ═══` markers, one
indent shallower, the way `survey-world.js` came out before it.

The chapters are **classic scripts sharing the page's global scope**, not modules,
and that is the whole trick: a `const` or `function` at the top of one chapter is
visible to every chapter loaded after it, exactly as it was visible to everything
below it in the closure. Nothing was renamed and no function was moved. Three rules
fall out of it, and the tests hold all three:

- **The order in `index.html` is the program.** A chapter may use anything a chapter
  above it declared. Hoisting no longer crosses files: a function called *at load
  time* has to be declared in the same chapter or an earlier one. (Called from a
  handler or the frame loop, anything anywhere is fine — by then every chapter has
  run.) The split was checked for this with a parser before it was made, and every
  harness boots the chapters one script at a time, so a chapter that reaches too far
  fails in `node` the way it would in a browser.
- **A chapter is a file in `game/` and a line in `index.html`, always both.** The
  smoke test fails if the folder and the page disagree, if a chapter is loaded twice,
  if any module is loaded after the first chapter, or if `boot.js` is not last.
- **A top-level name belongs to the whole page.** `test/smoke.js` fails if two
  chapters declare the same name — a second `function` would otherwise quietly
  replace the first for every caller — and `test/browser.js` fails if one takes a
  name the browser already owns (`stop`, `top`, `name`, …).

Adding to the game: find the chapter whose header describes the thing, and write it
there. A new chapter is a new file, a new `<script>` line in the right place, and a
row in the table below. The names are on the tin; `boot.js` is the only one whose
position is fixed, because it is the boot.

All of them must be loaded **before** the chapters, which capture each
global once. Loading one late is silent: the mode would play with no chart and
no almanac, and the menu would draw cards with nothing moving inside them. The
ordering is asserted in `test/smoke.js`, and `test/browser.js` checks the real
graph — the one the browser resolved, not the one a test read out of the markup.

## Controls

- Amber: `A` / `D` turn, `W` thrust, `Space` fire.
- Green: arrow keys turn and thrust, `Enter` fire.
- `O`: open the online panel from the title screen.
- `P` or `Escape`: pause locally or open the online game menu.
- `Tab`: watch another active ship in Battle Royale, or your own side in a Campaign.
- `1` / `2` / `3`: in a Campaign, order the allied wing to focus fire, defend, or regroup.
- `N`: on a cleared-mission screen, fly straight into the next mission.
- `C`: open Settings from the title or pause menu. It is one page on every
  machine: a rail of three categories — **CONTROLS** (tabs for MOUSE, KEYS,
  CONTROLLER and TOUCHSCREEN), **GAME** and **ACCOUNT** — with EXIT GAME and
  BACK at its foot, and one panel to the right of it. Arrows walk a list, right
  steps from the rail into the panel, left comes back out, `Enter` presses what
  is under the mark, and `Escape` leaves.
- **A gamepad**, in the standard layout, read from the moment a button on it
  has been pressed (a browser shows nothing before that). Left stick or D-pad
  turns; push forward, `RT` or D-pad up thrusts; pull back or `LT` reverses;
  `A` fires; `X` `Y` `LB` `RB` are the four Survey slots; `START` pauses. In a
  menu the stick or D-pad moves, `A` chooses and `B` goes back — a pad presses
  the same keys a keyboard would, so there is no second copy of any menu. The
  pause screen draws a focus ring for it (`pauseTaps` in `game/settings.js`) and
  the account door takes up, down, `A` and `B` (`padOnPanel` in `game/input.js`)
  — both were pointer-only until the 2026-10-17 bug sweep (C1a-6, C1e-7). The
  mapping is fixed; the CONTROLLER tab names what is plugged in, lists the
  layout and shows what is being pressed. Nothing is read by anything but the
  ship on this machine: online, your pad flies your seat.
- In a Survey: `F` sweeps a scan, `M` opens the sector chart, `L` opens the
  almanac, `E` docks at a station you are sitting in, and `Escape` leaves
  whichever page you are on. On the chart, drag or arrow to pan, `±` zooms, `C`
  recentres, `P` cycles the pin kind and a click drops or lifts one — the wheel
  zooms through nine steps, from 690,000 units across down to 8,300, and the
  widest fits any world the generator can roll; in the
  almanac the wheel and a drag both scroll, and clicking an entry opens it full
  size — arrows then page through entries without closing it. At a station the
  arrows move and `Enter` buys. On a phone every one of those is a tap or a drag,
  and the almanac counter is itself the button.

  The almanac was on `L` from the first day and almost nobody found it. A
  keybinding with nothing on screen pointing at it is a keybinding that does not
  exist, so the counter names its key and is itself the button.

Every weapon fires three-round bursts, except the campaign pilot on **Easy**, who
holds the trigger for a continuous stream; Hard and Impossible put the pilot back
on the burst. Keyboard bindings live under CONTROLS · KEYS and the camera under
GAME, and both are saved in local storage. The camera is **one answer for every
mode** — an older save holding three is collapsed on the way in. On a campaign
setup screen `E` / `H` / `I` pick Easy, Hard or Impossible. The mouse operates
menus only.

The menus are not still: asteroids drift behind them and two ships fly around
taking the occasional shot. That field is its own small world in screen
coordinates — it never touches the match's rocks, ships or arena — and it is
drawn only on screens that have no world of their own, so a paused match and a
result screen still sit over the real thing. It is deliberately faint enough for
menu text to read over, and it stops moving under `prefers-reduced-motion`.

Sound effects are synthesized in the browser with Web Audio — all but the guns.
Each kind of gun has its own laser, five small `.wav` files in `sounds/` made by
`sounds/make-lasers.py` (standard library only; run it again to change them, and
it writes the same bytes every time). Cannon, industrial beam, scatter gun and
war fan, seeker rack and swarm, rail lance: you can hear what just fired at you.
Opened straight off disk the page cannot fetch them, so every gun keeps a
synthesized voice underneath and plays that instead.

**Recordings and music are files dropped into a folder** (2026-11-29, Ric: "i
kinda want to get actual recordings", then "build it so i can drop files in").
A file in `sounds/sfx/` named for a sound (`explode.mp3`, `explode-2.wav`)
replaces that sound, and several files for one sound play one at random. Music is
layered (same day, Ric: "different music for different situations … a fight
with a boss … the leviathan … different areas … idle … biomes"): every moment
asks `game/music.js` for a list of cues, most particular first, and the first
with a file in `sounds/music/` plays. A boss fight asks for `boss`, `combat`,
then where you are; where you are is the Leviathan or the Vault, then whose sky
(`front`, `lawless`, …), then the biome (`BIOME_CUE`, by the player's names for
them), then `flying`. One `flying` track is a soundtrack and every other cue is
an upgrade. Cues cross-fade over nine seconds (Ric: "you should really be able to
tell the music is changing unless its something like a suprise attack"), an
ambush cuts in over 1.2 and a boss fight or a war rises over four (Ric: "almost
always fade in and out … unless its like a sneak attack"), and place has to hold for five seconds. Every 4½ to 6
minutes the music drifts to another fitting track (`musicDrift`; Ric: "every about
5 ish minutes the music should be shifting enough that you dont get bored"). Docking
changes no music (Ric, 2026-11-30: "it should just stay whatever the flying song
is"). The `dock` and `undock` sounds key off the station's own screens, not flying into reach of one (`STATION_SCREENS`; Ric: the music "is
changing when i go up to a station but it shouldn't"). Explosions are deep and
muffled (Ric: "too much. to arcady"), and then the whole set went the
same way (Ric: "i dont want it to feel like an arcade game by sound at all"): the
jingles, the ore note, hull-gone, the grapple and the fizzle have no beeps or
sweeps in them, and since 2026-11-30 they are other people's recordings. Being hunted is a fight: an armed ship that has
you as its `chase` marks `huntsYouAt` (pilots.js) and the music turns to `combat`
before the first round (Ric: "that sound change needs to happen before the first
bullet happens"); `combat` is "Constellation", Ric's pick. **Fighting
music is for real danger only** (Ric, same day: "it should only play in wars and
bosses. or when your getting close to death"): in Survey it is `boss` or `war` (inside a battle between the powers), each
falling back to `combat`. The one-more-hit warning (hull at zero) is the
`neardeath` alarm over whatever is playing, for ten seconds (Ric: "the music should continue and it should be an
alarm"); a stray pirate is still flying. The arena modes keep
two hits in six seconds. The first two combat tracks were removed as "way too
friendly". **A ship's normal gun is the
same sound every shot** (`SFX_STEADY`, same day): no shot-to-shot wobble on the
cannon and the beam, and each ship keeps one recorded take for life. The boss
music waits for the fight (Ric: it "should play when they start to fight you and
should stop playing after you kill them flee"): a boss marks `foughtYouAt` when its
own fighting code has you as its foe, and the music holds eight seconds past the
last; its sky alone is `lair`. The biome now comes before whose sky it is (but pirate
space and the Deep Void queue their song as the next one: `musicQueue`), as
`sounds/DIRECTION.md` (the sound brief Ric gave, with his own calls on top)
asked. Laser on rock is its own sound (sizzle, stone crunch, a thud when it breaks;
`tink` and `rock`), and a dead hull clangs as metal. Stars and black holes hum by
proximity, looped from recordings in `game/music.js` ("the sky's own sounds"), on the
SHIP & SPACE dial. New sounds
came with it: `hurt` (your own hull, apart from `hit`), `shield`, `hullzero`,
`dock`, `message` and `click` (every button, from the few places a tap or a
menu key spends one, and any change of page with no click just before it, which
is how the Survey pages' own keys click: `pageClickTick` in `game/music.js`),
each with a synth voice. The first real set went in the
same day: 17 CC0/CC-BY music tracks from OpenGameArt and 39 effects from
Kenney's CC0 packs, chosen by measuring them (`sounds/CREDITS.md` says where
each came from). **Every ship sounds like itself**
(Ric: "not crazy different they should fit the ships"): a sound a ship makes is
pitched by its hull's size (`sizePitch`, gentle and clamped), so a Skiff chirps
and a Tender booms off the same recording. A page cannot list a folder,
so `node sounds/scan.mjs` writes the list into `sounds/sounds.js`, and
`test/sound-files.js` goes red when a dropped file was never scanned. Every
recording is scaled to the level of the voice it replaces, and anything that
plays several times a second is cut at 0.2s, so the anti-annoyance limits below
still hold for real files. The synth voice stays underneath until a file
decodes. Music streams through `<audio>` elements routed through Web Audio
(an iPhone ignores an element's own volume), so it has its own MUSIC dial and
does not play off disk. `sounds/README.md` is the how-to: the names, formats,
sizes, licences, and `sounds/CREDITS.md` for where each file came from.

**If you can see it, you can hear it; if you cannot, you cannot.** A sound with a
place in the world is dropped when that place is off the screen, so a war two
screens away is silent until you fly into it. Sounds with no place — menus,
purchases, the round starting — always play. Online, the host sends every sound
and each guest decides by its own camera.

**SETTINGS → AUDIO** has the switch, a master volume, and one volume each for
weapons, impacts, ship & gadgets, and the interface. Every step plays a sound
off the channel it changed, so you hear the level you picked. Saved locally
(`kondrite.audio.v1`), like the other preferences.

**Not annoying, and measured rather than promised.** `test/sounds.js` renders
every sound through the game's own code and holds it to limits: no more than
20% of its energy in the 2–5 kHz band hearing is most sensitive to, no more than
15% above 5 kHz (that is hiss), and nothing that plays several times a second
lasting longer than 0.2s. What those limits caught the first time: a scatter gun
that was 38% harsh, every impact over 30% hiss from unfiltered white noise, a
beam that hummed for 0.44s at eight shots a second, and ore pickups playing the
round-start jingle. The engine also nudges every in-world sound up to 5% in pitch
so no two are identical, and plays the same sound twice inside 35ms once, so six
bots firing on one frame is one volley rather than a spike. None of this is a
substitute for somebody listening — the levels are matched, not tuned by ear.

**Somebody listening is `sounds/listen.html`**, the listening booth. Ric,
2026-11-29: "a hidden page which shows everything we have sounds for and a play
button i can click and hear the sound and what its for". Every effect with each
recording on its own button, the stars and holes, every music track, nine
scenes at the game's real timing with a LOOP, and the music names with no file
yet. `test/sound-files.js` fails if a sound or music name has no row, or a place is not explained. Each row
has notes to open (fine, too loud, too sharp, gets old fast…) and COPY NOTES
turns them into a short list to paste to whoever is fixing them. It borrows the engine out
of `game/sound.js` (and the sky's voices out of `game/music.js`) at load rather than keeping a copy, so it always plays what the
game plays; `test/sounds.js` checks it still finds it. Served only — it cannot
fetch the game off disk, and says so. Not linked from the game.

Sound starts on the first keypress or tap and can be muted
from the title, Settings or pause menu; that preference is saved locally.
Fullscreen is available from those same screens when the browser supports the
Fullscreen API. The whole page enters fullscreen so phone controls remain visible.

Phones support one ship per screen. Players can choose a directional stick or
left, right and acceleration buttons, resize and move every control, and enable
automatic fire — all of it under **CONTROLS · TOUCHSCREEN** in Settings. Whether
they appear at all is TOUCH CONTROLS on that same tab. The arrow layout
always fires automatically. Moving a control is its own screen, reached from
MOVE THEM: the pad floats over it live, at the real size, so you drag the
controls themselves rather than a picture of them, and everything that screen
has to say is kept in the top fifth of it, clear of where thumbs go.

## Online play

Online matches are host-authoritative WebRTC matches, one screen per player.
`net.js` uses one reliable data channel for control messages and one unreliable
channel for current world state.

`ONLINE` on the title screen opens one panel for both sides. It shows the lobbies
open right now — name, mode, host, players, and whether the lobby is open or
locked. Joining an open lobby is a click; joining a locked one is a click and a
password. `host your own lobby` names a lobby, picks the mode, optionally locks
it with a password, and puts it in that same list.

The mode is chosen when the lobby is made, not when it starts, so it travels in
the list and everyone knows what they are joining. Guests ready up and can see
what they are waiting to play; the host's start button appears only once
everyone has, and starting takes the lobby out of the list immediately.

That list is the whole of online play — there are no invite codes to copy or
paste. Session descriptions still cross between browsers, but the room service
carries them, so nobody handles one. Online therefore needs a room service: with
none configured, or none answering, the panel says so instead of offering a list.

The host must keep the Kondrite page open, but it can be in a background tab. An
inline worker keeps the simulation stepping when animation frames are throttled.
Brief connection interruptions get a recovery window; a player who fully leaves
is removed without awarding a kill or environmental death.

`net.js` contacts the configured STUN and TURN servers only while making an
online connection. There is no external request during page load or local play.
The host has a small shooting-latency advantage because guest inputs resolve when
they reach the authoritative simulation.

### When players cannot connect to each other

Most pairs connect directly and never touch a relay. STUN is enough for that: it
tells each end what its own address looks like from outside, and the two then
reach each other. It is not enough for everybody. Carrier-grade NAT on mobile
data, and most office and school networks, refuse inbound connections outright,
and no amount of describing your address helps. Those players can only be
connected by relaying the traffic through a third machine, which is TURN.

The relay is not configured in the page, because its credentials expire. The
room service mints short-lived ones and the lobby collects them from `GET /ice`
when it opens; see "A relay" below. With no relay on offer the game falls back
to its own STUN-only list and plays as it always has — the difference is only
ever visible to the players who could not have connected at all.

A relay is the last resort, not the default: the browser tries every direct
route first and falls back only when they all fail. So the cost is paid for the
minority who need it, and a relayed match still never involves the room service.

Two things in `net.js` exist entirely because of this. Relay addresses are
carried through the compact session-description encoding as their own kind — a
dropped one fails silently, since the browser gathers it, the encoding discards
it, and the pair that needed it simply goes on not connecting. And gathering
waits longer when a relay has been promised but has not yet arrived: a TURN
allocation is an authenticated round trip where a STUN binding is one packet, so
the old three-second cut would have spent the whole cost of a relay and then
left without it. When no relay is configured, that longer wait never applies.

## Room service

The room service is what makes online play work: it holds the list of open lobbies
and hands each guest's offer to the host and the host's answer back. It carries
those descriptions only; gameplay remains peer-to-peer, and it sees no gameplay
at all. All state is held in memory and expires automatically.

It runs in two places from one set of rules. `server/rooms-core.mjs` is the
service itself, written against nothing but `Request`, `Response` and Web
Crypto. `server/worker.mjs` runs it on Cloudflare for everybody;
`server/rooms.js` runs it on a laptop for whoever is working on it. The two
runners hold plumbing only — no limits, no origins, no password rules — so
there is no second copy to fall out of step with the first.

`GET /rooms` returns what the list shows: id, title, mode, host name, player
count, whether a room is locked, and its `prize` (a label like the mode, "" when
none: the catacombs' servers say which prize they are after, 2026-12-10), and `done`: a game that is over, still
listed, whose joins are turned away with 409 "finished" (the catacombs' crown lifted, 2026-12-11). The mode is an opaque label here — the game
decides what it means. A room's password never leaves the service — only a
salted hash is kept, comparison is constant-time, and a room stops answering
guesses after eight wrong ones in a minute. A correct password clears that
count, so one person fumbling cannot shut their own friends out. The host takes
its room down with `POST /room/<id>/close` when a match starts, rather than
leaving it in the list until it expires.

The list is shared with the catacombs (2026-12-01): its servers are rooms here too, with `mode: "catacombs"`
(`catacombs/multi.js`), and `game/lobby.js` shows only rooms whose mode is one of `MODES`. A new mode
there is listed; anything else in the list belongs to another game.

Room ids are generated by the host's browser and never typed by anyone. The
room's *name* is display text, and the password is the only secret.

### A relay

`GET /ice` returns the ICE configuration the game should use, and an empty list
is a normal answer meaning "direct connections only". Everything about why a
relay is needed is under "When players cannot connect to each other" above; this
is how to turn one on.

The service holds a Cloudflare TURN key and mints short-lived credentials from
it on demand. The account token stays in the service and never reaches a
browser. Credentials are asked for with a six-hour life and stopped being handed
out after four, so the worst set anybody is given still has two hours on it,
against a match measured in minutes. One set is minted per four hours, not per
lobby.

Two bindings turn it on, both optional:

| Name | What | Secret |
|---|---|---|
| `TURN_KEY_ID` | The TURN key, from the dashboard under Realtime → TURN | no |
| `TURN_TOKEN` | That key's API token | **yes** |

On Cloudflare, put the id in `vars` in `wrangler.jsonc` and the token in with
`npx wrangler@latest secret put TURN_TOKEN`. Locally, both are environment
variables:

```sh
TURN_KEY_ID=… TURN_TOKEN=… node kondrite/server/rooms.js
```

Nothing here is required and nothing fails loudly without it. A missing key, an
unreachable API and a malformed response all return the same empty list, and the
game plays on with direct connections — because a relay that cannot be minted
costs the few players who needed one, not everybody.

Anyone the origin allowlist admits can collect credentials and spend your relay
quota on their own traffic. The short life and the rate limiter bound that; they
do not eliminate it. Relay traffic is billed per gigabyte after a free tier, so
it is worth watching the first time this is switched on.

### Running it locally

No account, no network, nothing installed:

```sh
node kondrite/server/rooms.js
```

Then point the game at it without editing anything — open
`http://localhost:8912/projects/kondrite/?rooms=http://localhost:8787`. Two
browser tabs are enough to test the list, a password, ready-up and a start.

When that process sits behind one trusted reverse proxy, start it with
`TRUST_PROXY=1`. Leave that off when it is exposed directly; otherwise clients
can forge the address used by the request and password throttles. On Cloudflare
none of this applies — the edge sets an address the caller cannot touch.

### Deploying it

The live service is a Cloudflare Worker with one Durable Object. From
`kondrite/server`:

```sh
npx wrangler@latest deploy
```

Or, away from the computer, from GitHub: **Actions → Deploy room service → Run workflow**
(`.github/workflows/rooms-deploy.yml`, added 2026-12-11; works from a phone). It runs the smoke test,
then deploys with the same `CLOUDFLARE_API_TOKEN` secret as the site's Worker. Nothing deploys on push.

The first deploy prints a `https://kondrite-rooms.<subdomain>.workers.dev` address. Put it
in `ROOM_HOST` in `game/lobby.js`, and make sure the site's origin is in `ALLOWED`
in `server/rooms-core.mjs`. Until `ROOM_HOST` is set, the online panel reports
that there is no room service rather than showing a list.

A Worker runs in many isolates in many places and two of them share no memory,
so the room list lives in a single Durable Object named `kondrite` — one list,
one place, everybody looking at the same thing. It never writes to that object's
storage: rooms are worth twenty-five seconds each and the host's next heartbeat
rebuilds them, so persisting them would spend the free plan's daily write
allowance on data that is already stale. Being evicted while idle costs an empty
list, which is what a restart has always cost. The class must still be declared
with `new_sqlite_classes` in `wrangler.jsonc` — that is what makes it free-plan
eligible, and the backend cannot be changed after the namespace is created.

## Files

| File | Responsibility |
|---|---|
| `index.html` | The page: markup, styles, and the script tags in the order the game needs |
| `game/` | The game, in forty-five chapters that share one global scope and run in this order: |
| `game/setup.js` | THE ARENA — Canvas, the two coordinate spaces, the modes, the base tuning, the stationary hazards and the players. Everything else is built on the numbers here. |
| `game/controls.js` | CONTROLS — Thumb controls, the four slots as keys, key names, the settings-page state and how the ship is flown. |
| `game/sound.js` | SOUND — The synthesised sound engine: how loud, which dial, the compressor and the limiter, and the recordings dropped into sounds/sfx/. sounds/listen.html lifts this file at load, so its section markers are load-bearing. |
| `game/music.js` | MUSIC — The music dropped into sounds/music/: which cue the game is in, cross-fades, and the MUSIC dial; and the stars' and black holes' hum. |
| `game/field-sounds.js` | FIELD SOUNDS — The held sounds: hull strain, scanner static, a missile after you, engines going by; and a job's cargo all aboard. Recordings only. |
| `game/input.js` | INPUT — The glass from the first touch, orientation, the way out of a page, the controls screen, driving settings from the keyboard, the raw input layer, and the gamepad. |
| `game/world.js` | THE WORLD STATE — The world record, how far out Survey sits, the empty room, wrecked hulls, the 3.4 ramp and the clock a menu runs on. |
| `game/physics.js` | PHYSICS — Camera, walls, the edge of the world, gravity, debris, deaths, the claw, firing what you bolted on, shoving and rock contact. |
| `game/campaign.js` | CAMPAIGN — The three scripted missions as one war: mission feel, what interrupts you, the campaign flight AI. |
| `game/survey.js` | SURVEY — The fourth mode, introduced, and where its book lives. |
| `game/ships.js` | THE SHIPS — The roster, what each hull looks like, and what a boss looks like. |
| `game/survey-outfit.js` | SURVEY — OUTFITTING — Two axes, life support, the furniture of a world, worlds and where they may stand, cargo, the refit, parts and their slots, weights, and the devices you press: grapple, cloak, EMP. |
| `game/survey-sector.js` | SURVEY — THE SECTOR — What makes a boss a boss, weapons as parts, builds, the almanac, the station and what it is short of, the light drive, landmarks, the ladder, what kind of sector this is and how big the war is. |
| `game/survey-chart.js` | SURVEY — THE CHART — The book, asking for a word, naming pins, wiping a survey, the gate lattice, one chunk, stations as places ships pass through, and landmarks. |
| `game/survey-leviathan.js` | SURVEY — THE LEVIATHAN AND THE VAULT — Building the two made places: the Leviathan's bays, flanks, bulkheads, hold and wreckage, its outline as data, and the Vault's shells and core. |
| `game/survey-streaming.js` | SURVEY — STREAMING — Streaming chunks in and out, ships that follow you out of their chunk, the rock index, solidity for everybody, and what a round runs into. |
| `game/survey-setup.js` | SURVEY — SETUP AND THE SCAN — setupSurvey, the sandbox loadout, the arrow once the gate is open, finding things, the pulse, what each return is called, and what everybody else is doing. |
| `game/pilots.js` | WHO IS FLYING IT — How a good pilot fights, hull against hull, gravity for everybody, wants turned into somewhere to be, and what is lying about. surveyTraffic is the spine: what a ship notices, where it wants to be and how it steers there are here; what happens to it and what it fires are in traffic.js. |
| `game/traffic.js` | WHAT A TRAFFIC SHIP DOES, BESIDES FLY — The phases of one traffic ship's frame that surveyTraffic (pilots.js) hands off, in the order it calls them: swallowed by a star, adrift, a distress call, stunned — each of which ends the ship's frame and says so by returning true — then bumping into you, and firing. |
| `game/survival.js` | SURVEY — STAYING ALIVE — Running at light, the low-tank warning, repairs, dying, what a part does when you die, and the spares in the hold. |
| `game/sector.js` | THE WORLD — TRADE — The two tracks, salvage, selling, stations that want something, what a place deals in, who pays best, and who takes the strange ones. |
| `game/sector-places.js` | THE WORLD — PLACES — Solid things, gates, sentries, the devices driven (drones and shots included), caches, stations, worlds you can put down on, and remembering. |
| `game/bosses.js` | BOSSES — The bosses, the queen's bugs, five ways to fight, handing water across and asking what a thing is. |
| `game/factions.js` | THE FACTIONS — Where the parts go, the first two minutes, company, a galaxy already at war, what the sector thinks of you, fitting and building, the ice melter, and how battles end. |
| `game/war.js` | THE WAR MOVES — The war's turn, traffic built from it, a quiet home, company, battles in progress, ships with names, what a scan calls a ship, and the hangar. |
| `game/survey-bearings.js` | SURVEY — BEARINGS — Where things are: the nearest part left, where a manifest part actually is, what the arrow points at once the manifest is done, the gazetteer, mapping the sky, and the warning. |
| `game/survey-tick.js` | SURVEY — THE TICK — The background, the sky knowing where it is, and surveyTick: one frame of Survey. |
| `game/living.js` | THE LIVING WORLD — Powers with needs, provinces with resources, five actions and the events they leave behind. Nothing here writes a story: rules make pressures, pressures pick actions, actions make events, events change the world, and the world remembers. The player is one more actor in it. LIVING-WORLD.md is the brief; this is its first version — §27 with §16 and the front of §28 — built on the war that already moves the borders (war.js) rather than beside it. |
| `game/jobs.js` | SURVEY — JOBS — A station's job board: what the stations it knows are short of, as work you can take; what you have taken; and what you have done for whom. Every offer is a real shortage, and delivering is the ordinary sale. |
| `game/comms.js` | SURVEY — TRANSMISSIONS — What has come in over the radio: the big changes near you, each with where the ship heard it, and the messages addressed to you. Nothing here reaches the flight screen as a sentence. |
| `game/leads.js` | SURVEY — LEADS — Two things picked up during the opening that are not yours to finish yet: a tracker that is not one of your six, and a signal that answers the beacon. Each is a bearing to a landmark that already stands in the sector, kept until you find it. |
| `game/survey-draw.js` | SURVEY — DRAWING — Drawing the sector and the world: nebulae, stations, words around circles, what a thing is at a glance, a working engine, what the devices leave behind, and the Leviathan's plates. |
| `game/survey-warrens.js` | SURVEY — THE WARRENS, AND THE ORDER IT IS DRAWN IN — The Warrens' rock, traced rather than stamped; the Vault; and drawSurveyWorld, which draws everything in survey-draw.js and here in the order it stacks. |
| `game/survey-state.js` | SURVEY — WHAT THE INTERFACE IS HANDED — surveyState(): everything survey-hud/ reads, gathered once a frame. A new thing on a Survey page is a field here and a line in its survey-hud/ file. Then what the front page says about your sector, and where a ship is allowed to appear. |
| `game/multiplayer.js` | MULTIPLAYER — Networking, which pages stop the clock, what this client saw, and the bots. |
| `game/pointer.js` | POINTER AND TOUCH — Pointer and touch, flying with the mouse, pages that scroll, two fingers on a map, and a button you can lean on. |
| `game/update.js` | UPDATE — One step of the simulation. |
| `game/draw.js` | DRAWING — Drawing a frame, and one hull drawn the same way for everybody: ships, turrets, motherships, planets. |
| `game/menus-and-hud.js` | MENUS AND THE HUD — The field behind the menus, the minimap, tapping the menus, the campaign and match HUDs, the menu in two steps, and the machines one floor down. |
| `game/front-page.js` | THE FRONT PAGE — The attract loop, wired to attract.js. |
| `game/machines.js` | THE MACHINES — The arcade machines, their boards, the real board, the competition, the settings page and registering a control. |
| `game/settings.js` | SETTINGS — The controls page: keys, the touchscreen, the game, what it sounds like, you, the rail and moving the pad. |
| `game/loop.js` | THE LOOP — The frame loop, and keeping the host alive in the background. |
| `game/lobby.js` | THE LOBBY — The lobby, who is sitting where, the room service and the list. |
| `game/account.js` | THE ACCOUNT — The account, the door, the field behind it and the save button. |
| `game/boot.js` | BOOT — The opt-in debug API for the harnesses, then the boot: read the keys, size the canvas, hand the modules the engine, start the frame loop. Loaded last on purpose. |
| `net.js` | WebRTC links and compact session-description encoding |
| `cloud.js` | The account, and the book kept in it. No SDK, no request until asked |
| `config.js` | The account service's URL and publishable key. Blank means no accounts |
| `supabase/schema.sql` | Three tables: the private save, and the two the boards are made of. Run once in the SQL editor |
| `supabase/admin.sql` | Ric's view of the pilots: an `admins` table and the admin-only functions `admin/kondrite.js` calls (list, rename, wipe a save, clear scores, ban, delete). Run once after `schema.sql`, then add his account to `admins` by hand |
| `survey-world.js` | Where you are and what that means: chunk identity, the danger curve, the region lattice and the Warrens' rock. Pure functions of a seed and a pair of coordinates |
| `survey-save.js` | The book: where it is kept, the four pieces a read is made of, and the write |
| `survey-hud/` | Survey's interface, one file per page: the flight panel, the chart, the almanac, the station, the workbench, the ship, the record, the hangar, the machines |
| `menu.js` | The mode cards' moving pictures — five dioramas, drawn rather than filmed |
| `attract.js` | The front page: a run being flown, on the game's own flight model and gravity |
| `sounds/make-lasers.py` | Writes the five gun sounds beside it, from nothing but the standard library |
| `sounds/listen.html` | The listening booth: everything there is a sound for, what it is for and a PLAY button, with notes in plain words |
| `sounds/README.md` | How to add a recording or music: the names, formats and licences |
| `sounds/scan.mjs` | Lists the files in sounds/sfx/ and sounds/music/ into sounds/sounds.js (`--check` only says whether it is current) |
| `sounds/sounds.js` | Generated by scan.mjs: the sound files the game loads. Never edited by hand |
| `sounds/CREDITS.md` | Where each dropped-in sound came from, and its licence |
| `sounds/DIRECTION.md` | What Survey should sound like: Ric's own calls, then the full sound brief, then the order to build it in |
| `server/rooms-core.mjs` | The room service: every rule, no plumbing |
| `server/worker.mjs` | Runs it on Cloudflare, in one Durable Object |
| `server/rooms.js` | Runs it on a laptop, with nothing installed |
| `server/wrangler.jsonc` | Deploy configuration |
| `test/page.js` | Not a suite. What the page loads, in the page's order, so a new module reaches every harness without editing one |
| `test/smoke.js` | Dependency-free syntax, transport and service checks |
| `test/campaign.js` | Headless play-through of all three missions to a verdict |
| `test/survey.js` | Headless survey: chunk purity, endless space, almanac reachability, chart persistence, solidity, the economy, the Leviathan's corridor |
| `test/menu.js` | The two lanes, the card row's arithmetic, and that every card starts what it advertises |
| `test/attract.js` | An hour of the front page: what turns up and when, how long it goes quiet, whether a slingshot throws |
| `test/ui.js` | Every control on every page, at four shapes of glass, on a desk and on a phone: on the screen, big enough to press, and not buried under something drawn later |
| `test/biomes.js` | The geography of a sector, measured: how many patches are in reach, how big one is, and what a line out of home crosses. Takes a seed |
| `test/sound-files.js` | Every file in sounds/sfx/ and sounds/music/ is listed in sounds/sounds.js, and the recording levels and music fallbacks name real sounds. Quick lane |
| `test/sounds.js` | Every sound rendered and measured: how harsh, how much hiss, how long for something that repeats, whether repeats vary, whether a volley stacks, and whether every volume dial reaches silence. Needs Playwright |
| `test/rocks.js` | Which rocks might be touching: the real broad-phase finder lifted out of the game and run against all-pairs on the same fields. Counts, never milliseconds |
| `test/save.js` | The book: parse, migrate, validate and the loader that decides what to do when one says no. An old save lands where a new one does, a future one is refused, a corrupt primary falls back to the backup, and a bug in the reader is not a corrupt save |
| `test/fog.js` | The chart's round trip through storage, on its own and in milliseconds: a refused import may not damage the chart it declined to replace |
| `test/warrens.js` | The cave region: that its rock agrees with itself across a chunk line, that the passages join up, and that nothing — the ship included — is ever left inside solid rock. Takes a seed |
| `test/living.js` | The living world, run without a player: four hundred political turns on a seeded generator, then the record is asked whether anything happened and only the five things, whether every number stayed in range, whether it has inertia (no war inside the cooldown after a peace, no raid on the same neighbour inside its cooldown), whether the news frames one war three ways without changing the facts and never writes anything, whether a kill, a delivery into a shortage and a rescue land as yours, whether it survives the book and the validator refuses what does not belong, whether the board is bars and a triangle rather than words, and §28: whether leaders come and go for reasons and never change the law twice inside a cooldown, whether a closed border tariffs a station's live price and leaves the quiet one alone, whether a price posted on a raider is paid on that kill and no other; and the people: whether a left-alone sector is loyal, whether pressure with the guns on keeps them paying and without makes a named cause, whether a withholding province really pays nothing, whether a cause nobody comes for holds its own sky and survives the book, whether an invented freehold is refused, whether one taken back is gone, and whether every secession across long runs had a cause behind it for the full term |
| `test/jobs.js` | The job board: every offer is a real shortage at a station the generator really makes, no shortage means no row, taking one puts the dock on the chart by name, the bonus is paid once and only when the count is met, a need that goes away lapses the job, and none of it can be planted by a hand-edited book. |
| `test/comms.js` | Transmissions: news is only ever an event in the record, worded by the record's own line; small or far things are not news and a war is; scan, unconfirmed and station report are told apart and docking confirms; the flight screen carries a count and no sentence; the page reads on opening; the book round-trips and comes in clamped. |
| `test/lessons.js` | A part teaches the room it lights: the pairing is the one that makes sense and every room has exactly one part, every part has an errand about what the part is, an errand is ticked where the thing is done and only once its part is home, and the missions page keeps it until then. |
| `test/encounters.js` | Encounters that continue: a saved ship met again with cargo puts its real dock on the chart once, an empty one invents nothing, a destroyed one stays on the record as lost (or "destroyed by you") and never flies again, a second escape is remembered, the page keeps no tally, and the book keeps all of it. |
| `test/leads.js` | Leads, over four seeds: each points at a landmark the sector really has, is given once, arrives on COMMS as unconfirmed with a bearing and no place, says its range in words, takes the arrow only when a tank can reach it, closes when the place is found, and cannot be planted by a book. |
| `test/gamepad.js` | The gamepad, with a fake `navigator.getGamepads` the test owns: nothing plugged in changes nothing; the CONTROLLER tab names the pad without its driver id, lists the layout and shows what is pressed; at the title A is Enter exactly once however long it is held; in the cockpit the stick turns, the stick and RT thrust, A fires without pressing Enter, X is slot one and START pauses; and unplugging lets go of everything |
| `test/door.js` | The account layer and the boards, which every other suite stubs off: that a copy with no account service is a whole game, that the guest door is gone from the markup as well as the logic, that signed out neither the game nor the machines open, that a cached session plays with every request failing, that being unreachable does not sign anybody out while a refusal does, and that an email never becomes the public name · and for step 5: that `saves` stayed private while `scores` became public, that no policy lets a score be edited or deleted, that a local game reports nothing, that you can only ever be the reporter, and that a report survives a closed tab |
| `test/browser.js` | The only suite that needs a browser, and it asks only what one can answer: does the page load its own modules, does the canvas draw, does the account panel take typing, does the wheel move a page, does a part drag into a slot, does a run survive a real reload, and does it lay out on a phone. Needs Playwright — see below |

The game intentionally remains self-contained. Do not add a framework, bundler or
runtime dependency for changes that fit the existing static architecture. That
rule is about **the game**: what gets served is still static HTML, CSS and
JavaScript, with no build step and no third-party script on the page.

`test/browser.js` is the one exception and it is not a runtime one. Playwright
is a test-time dependency, installed inside `test/` and ignored by git, and
nothing the browser downloads depends on it. It is skipped with a message
rather than failing when it is not installed, because the fast suites are the
ones that have to run everywhere:

```sh
cd kondrite/test && npm run setup
```

It exists because the ten headless suites share one blind spot. They run the
game inside `vm` with a hand-built window and a canvas context whose every
method is a no-op — which is what makes them fast enough to run on every change,
and it means the thing that is wrong can be the very thing being stubbed. Three
bugs shipped through that gap: a module the page loaded in the wrong order, a
canvas left at its intrinsic 300×150 because `inset: 0` does not stretch a
replaced element, and a keydown handler that took `a`, `w`, space and Tab
straight out of the account panel's email and password fields as they were
typed. All three are invisible to a stub and obvious in a browser.

The other half of the gap is **dispatch**. A headless check reaches for the
interface's own methods — `grabAt`, `recordScrollBy` — and so proves the
interface works while saying nothing about whether any gesture reaches it. Both
of the bugs found the day this suite was written were of that shape: splitting
Survey's pages left the wheel and the drag routed to a page name that no longer
existed, so the record page could not be scrolled and nothing could be dragged
into a slot, and every headless suite passed throughout. What is checked here is
always the gesture, never the method.

## Verification

A fresh survey opens on the intro card (`surveyIntro`, once per book). Every
headless harness sets `KONDRITE_NO_INTRO` on its window stub so the checks that
press a key the moment a survey starts are not eaten by the card; the one check
about the card sets `globalThis.KONDRITE_INTRO` to let it through. A new harness
needs the same line.

```sh
node kondrite/test/smoke.js
node kondrite/test/campaign.js
node kondrite/test/survey.js
node kondrite/test/menu.js
node kondrite/test/attract.js
node kondrite/test/ui.js
node kondrite/test/biomes.js
node kondrite/test/rocks.js
node kondrite/test/save.js
node kondrite/test/fog.js
node kondrite/test/warrens.js
node kondrite/test/door.js
node kondrite/test/browser.js   # needs Playwright; skips without it
```

The closing wall and the spawn rules cannot be checked by looking at them. With
`?debug=1`, `window.__cf.step()` advances one frame and `window.__cf.live()`
returns the live `ships`, `rocks`, `hazards`, `bounds` and `clock`. Overriding
`performance.now` with a clock you control turns that into a harness: a whole
match runs in a few thousand calls instead of a minute, and every frame can be
checked for a ship outside the wall, inside a rock, inside a gravity well, or
held against the wall. That is how the wall and spawn bugs were found and how
the fixes were confirmed — ten matches, ~22,000 frames, 96 respawns, no
violations. Do not debug these by watching them.

The campaign is checked the same way. `?debug=1` also exposes
`window.__cf.start(levelKey, pilots)` to begin a mission without the menus,
`window.__cf.campaign()` to read the mission controller, `window.__cf.squad()` to
issue a wing order, and `window.__cf.draw()` to force a frame.
`test/campaign.js` uses them to play all three missions to a win or a loss with
the pilots on autopilot — cycling squad orders, drawing every screen and capital
ship, and watching the phases advance. It asserts every frame that no ship leaves
the arena and no position goes non-finite; that salvage drops and radio chatter
fire; that every mission seeds asteroids and gravity wells; that the convoy has a
destination planet and crosses to it at a genuinely constant speed; and that the
hard mission stays winnable — the allied fleet, unaided, has to carve real
subsystems off the mothership. Because a real pilot only ever helps
— defending the objective, spending salvaged guns, commanding the wing — a
mission the autopilot can nearly finish is one a person certainly can. Convoy is
an escort, so its bar is that a passive run still carries the transport most of
the way home. Do not debug these by watching them either.

Survey is checked the same way, and for the same reason: a mode with no opponent
has no "did you win" to assert on. An endless sector cannot be checked by
enumerating it either, so what is checked instead is that generation is **pure**
— the same chunk built twice is identical, neighbouring chunks are not, and the
chunk you start in never holds a hazard — and that space really is endless: six
minutes of full burn must simply keep going, with rocks still around the ship
and hazards still being made 130,000 units out.

`?debug=1` exposes `window.__cf.survey()` (the controller), `.catalogue()`,
`.chunk(cx, cy)`, `.scan()`, `.find(key)`, `.hud()`, `.leave()`,
`.key(code)` and `.hold(code, on)` — which presses a key the way a player does,
because `readLocalInput` rebuilds every ship's input from the held-key set each
frame and Survey has no bot to fly itself.

Two things about that harness are worth knowing before writing another test with
it. **A ship that turns continuously orbits**: the turn radius at full burn is
about 110 units, so a "fly around and see" loop charts a smudge. **A ship that
turns by the same angle every leg closes a polygon** and comes back to where it
started. Both were written, both passed a `charted > 0` bar, and both were
measuring nothing; only a walk that does not close actually crosses a sector.

### Changing the generator: fingerprint it

`survey-world.js` is where the sector comes from, and its cave code is the
hottest thing in the game — a CPU profile of chunk generation put 84% of it
inside three functions (`caveHash`, `segDist2`, `tunnelNear`). It is worth
making fast, and it is also the one file where "it still passes" is not enough:
a saved survey stores a *seed*, so the worlds it names have to still be there.
Change what a seed generates and every chart, pin, almanac entry and part site
in every save points at terrain that no longer exists.

So the bar for touching it is not the suite. It is a **fingerprint**, taken
before and after, which has to come back byte-identical:

- 4,000 chunks hashed whole — planets, hulks, caches, stations, wells, fields
  — minus one field. A chunk carries the traffic that starts in it, and a
  traffic entry's `speed` comes off its hull's row in the ship table, so
  re-balancing the roster moved 153 of 4,000 chunk hashes while every scrap of
  terrain stood still. That is tuning, not terrain: the ship is gone the moment
  you leave and is rebuilt from the table next time, and nothing in a save
  depends on it. Where a ship *is* still counts; how fast it cruises does not.
  A gate that cries wolf over balance changes is a gate people learn to ignore
- per Warrens region, 360,000 `caveSolid` samples on the cave lattice itself,
  20,000 samples of the continuous `caveFill` / `caveEdge` fields, and every
  streamed disc in the 7x7 chunks around it
- all of that across several seeds

That is what made the current speed-up safe. `tunnelNode` and a cell's segment
list are memoised, `segDist2` writes into one scratch object instead of
allocating per segment, and `Math.sqrt` comes out of the segment loop because
`d < bd` and `d² < bd²` choose the same segment. Chunk generation went from
1.861 ms to 0.922 ms, `test/warrens.js` from 182s to 52s, and every hash above
was unchanged on every seed. All four caches are pure functions of a cell and
the sector seed, so they empty in `clearCaches` — a cache that outlived a reset
would lay the old sector over the new one.

Two traps, both of which caught this work:

- **Take the fingerprint through the debug hooks, not the module.**
  `window.KondriteSurveyWorld` is the *factory*. Reading `caveSolidAt` off it
  gives `undefined`, and a `typeof` guard around that turns the whole check into
  a silent no-op that reports success. Use `cf.caveSolid`, `cf.caveFill`,
  `cf.caveEdge`, `cf.chunk().caveSegs`.
- **Measure with the machine to yourself.** A suite run against three other node
  processes reported 2,469 seconds of wall clock for 348 seconds of CPU. Compare
  `real` against `user`; if they disagree, the number is about the machine.

### Changing the traffic: trace it

The traffic AI has the same problem as the generator from the other side: the
suites ask whether a raider *eventually* attacks, so a change that moves one
decision by one frame passes all of them. `test/traffic-trace.js` hashes every
traffic ship, the player, every round in the air and the purse, every frame, over
sixteen ninety-second flights — four seeds, and on each a home start, the busiest
safe lane, the busiest contested sky and the most dangerous sky with anybody in
it, with a fixed pair of hands on the controls. Time and `Math.random` are the
harness's, so a flight is the same flight every run.

```sh
node test/traffic-trace.js          # about four minutes
```

**A refactor must leave every hash as it was.** A change in behaviour will not,
and should not — then the other suites are the judge. It prints how many ships,
kinds and rounds each flight saw, because a trace of an empty sky proves nothing.
It reaches about four fifths of `surveyTraffic`'s loop; the rest is rare (a ship
swallowed by a star, an EMP stun, a ram), so when moving code in those branches,
also check that every name it uses still resolves — that is how the phases in
`game/traffic.js` were moved out of the loop.

`test/survey.js` also proves every telemetry condition can fire and
that none fire on an empty block, that every almanac entry has its own picture,
that all seven landmarks are placed at distinct bearings, and that the chart and
the flight path round-trip through local storage — including that a new seed
does not inherit the old sector's almanac.

For visual changes, also test the title, Settings, each mode, the pause menu and a
375px-wide phone layout. For online changes, run the room service locally and
point the game at it with `?rooms=http://localhost:8787`; two browser tabs are
enough to test the list, a password, ready-up and a start. Add `?debug=1` locally to expose `window.__cf` for browser
test harnesses; normal production loads do not expose mutable game state.
