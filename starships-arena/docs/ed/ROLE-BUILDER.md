# Custom roles: files and tools

A custom role (Role → Goal → Task → Action) is built from behaviour that exists in code. How behaviour works is described in `docs/ai/AI.md`.

## The limit
A role file combines behaviour that exists in code. A new kind of measurement or action needs programming. No scripts in role files: they would make imports unsafe and repeatable battles harder to guarantee.

## Descriptions and validator
* `sts/js/sim/mind/catalogue.js`: every name, built or not, with value type, contexts it needs, arguments, role settings it reads; sets with what they hold; actions with their component and data fields; cancel rules with their arguments. `STS.mind.describe(kind, id)`.
* `sts/js/sim/mind/validate.js`: `STS.mind.validateRole(roleId, data)` is the strict check an import must pass. `STS.mind.validate(data)` checks a whole data set. `STS.mind.lint(data)` is the same, but accepts names that have no code yet (the shipped unfinished roles). All return problems as text and never throw.
* `tools/role-fuzz.js`: random mutations of a role; whatever the validator accepts is forced to run.

The role library calls the validator for every role it is given.

### Adding an input, set, action or cancel rule
Register it under its catalogue entry and check the entry against the code (type, contexts, settings, arguments, data fields). A test fails for a registered name without an entry. Then run `node tools/role-fuzz.js`.

### Choices (the owner may veto them)
* Unknown fields are refused, so a misspelled field cannot be silently ignored.
* Numbers must be inside the data's limits (scores −200 to 200) and curve points in order of x.
* `craft.hasTask` must name a task that exists, but the role does not need to have it: shared goals look at tasks of other goals (`engage` looks at `fallBack`).
* A role's `roleEvaluationRadius`, `intelligence` and `standoffFraction` must equal its entries in `roleParams`, which is what the engine reads.
* No goal is compulsory, not even self preserving or power management.

## Role library and file format
* `sts/js/sim/role-library.js` (`STS.mind.library`). `parse(text)` checks a file, `add(doc, { replace })` puts a role in, `copy(fromId, newId, name)` makes a new document from any role, `text(id)` exports. `STS.mind.data()` returns the shipped data with the added roles merged in. Code that reads roles, goals or tasks must use it, not `STS.data.decisions`.
* File format `sts-role`, version 1, at most 256 KB: described at the top of `role-library.js`. It holds the role, its settings and its own copies of every goal and task. An id the game already has is refused.
* Every edit gives a new data object, so the settings schema cache is rebuilt.
* A role definition may hold `hint` and `needs` (`weapon`, `converter`). The shipped ones are part of the role data.
* A task may hold `countsAs` (`chargeUp`, `restockChargeUp`, `drawEnergy`), so a copy still counts for `craft.chargingUp` and `craft.hasOtherMove`. `copy` sets it and repoints `craft.hasTask`.
* A craft's `roleConst` works for an added role as for a shipped one. A file may also carry the role's own `defaults` for `c:` and `a:` numbers.

### Choices (the owner may veto them)
* The library is kept in memory only: it is empty after a reload.
* Categories, marker types and the constants a file does not override are the game's, not copied into the file.
* A shipped role cannot be replaced, only copied under a new id.

## Files that carry roles
* Loadout files, scenario files and the battle data combat starts from have an optional `roles` field: a list of `sts-role` documents, one for each added role that a craft has chosen or holds constants for. Shipped roles are not carried, so other files are unchanged.
* `STS.blueprint.make` writes the field. `STS.blueprint.parse` adds the file's roles to the library before it reads the ships. `STS.scenario.toBattle` and `STS.deploy.buildBattle` put the field on the battle; `STS.sim.createWorld` adds those roles.
* `STS.mind.library.include(list)` (all or nothing) and `usedBy(configs)`.
* The game has no saved battle file. "Battle files" was built as the battle data above, which can be turned into JSON and fought with an empty library.

### Choices (the owner may veto them)
* A file whose role has the id of a loaded role with different content is refused, never replaced. No screen can remove a role, so the player must reload the page.
* A refused file adds no role. A role that nothing in the file uses is not kept.
* A scenario carries each role once, not again inside its ships' loadouts.
* A role loaded from a file is then offered in every role list until the page is reloaded. The library itself is still not saved.
* The role constants file (`sts-role-constants`) carries no roles.

## The Constructor's Roles tab
It copies a role, edits its numbers and factors (add, change, remove), adds goals from other roles, removes goals and tasks, validates, saves to the library, and downloads and loads files (`sim/role-draft.js`, `ui/constructorRoles.js`, `ui/constructorFactors.js`).

Not built: editing cancel rules, adding single tasks, creating goals or tasks from nothing, changing actions, editing the role's hint and needs, and keeping the library after a reload.

Do not remove or replace a role while a battle is running. A file read on a Constructor tab keeps the old `roles` on its document; `make` ignores them and writes the library's. After an edit, a craft may hold `roleConst` keys that no longer exist; launch is refused until they are reset.
