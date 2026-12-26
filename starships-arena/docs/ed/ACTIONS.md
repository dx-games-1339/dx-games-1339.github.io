# Actions

Read with `DECISIONS.md` section E.

    Role -> Goal -> Task -> Action(s) -> device (engine, weapon, converter, power, marker)

Tasks decide what a craft wants; actions drive the devices. Manual commands in debug mode create the same actions, with no task.

## Words
* **Action** (new): a persistent order stored on the craft (`craft.actions`), run every tick by `sim/actions.js`.
* **Planner:** picks a point, target or parts for a task. The task data field `action` and the config keys `a:...` and `t:.../action/...` keep their names, because saved files use them.

## Action model
    { uid, type, slot, params, owner: null | taskUid, state: 'pending'|'running'|'waiting'|'paused', progress: { shots, hits, given } }

| Type | Slot | Params | Ends |
|---|---|---|---|
| move | move | x, y | arrival (completed) |
| jump | move | x, y | placeholder: refused, "jump is not implemented" |
| shoot | weapon:<weaponId> | targetId | only by removal |
| shootAtDistance | weapon | targetId, distance | only by removal |
| shootAtHitChance | weapon | targetId, hitChance (0..100) | only by removal |
| shootTimes | weapon | targetId, times | after the Y-th shot fired |
| shootUntilHits | weapon | targetId, hits | on the Y-th hit arriving |
| transfer | converter:<id> | targetId | target full, or left range after having been in it |
| transferAmount | converter | targetId, amount | as transfer, or amount delivered |
| switchOn / switchOff | power | partIds | the switch finishes |
| placeMarker | marker | markerType, x, y | at once |
| clearMarker | markerEdit:<markerId> | markerId | at once |
| modifyMarker | markerEdit:<markerId> | markerId; any of x, y, range, value, lifetime, targetId, data | at once |

`clearMarker` and `modifyMarker` are refused unless the craft is assigned to the marker. They end no task.

Rules:
1. One action per slot. A new one replaces the old. An **identical** one (same type, slot, params) is kept as it is, device state (aim, cooldown) included; only `owner` changes and `progress` restarts.
2. Shoot variants share one implementation with optional limits; transfer variants likewise.
3. **Removed** when: the target is destroyed or unknown; the craft is destroyed; the system it needs is permanently off (Damaged, Disabled); its owning task ends; the player cancels it; its end condition is met.
4. **Paused**, not removed, while the craft is offline or the part is switched off or being switched.
5. **Waiting**: condition not met (distance, hit chance, maximum range, energy, converter out of range before it was ever in range). The weapon still aims and holds fire.
6. A task ends `completed` when all the actions it owns completed, `cancelled` if one was cancelled by the world. A task that owns **no** action (holding) is ended only by its cancel rules and deadline.
7. Holding or stopping is the absence of a move action: removing one halts the craft (`sim.halt`), unless it completed or a new move replaces it.
8. Actions treat all craft alike: allies can be shot, enemies can be fed. A craft cannot target itself.
9. The simulation stays pure and seeded. `sim/actions.js` draws no random numbers.

## API
    STS.sim.actions.register(type, spec)     // { slotKind, params, check, apply, step, release }
    STS.sim.actions.set(world, craftId, { type, slot, params }, opts)   // { ok, action?, reason? }; opts.owner
    STS.sim.actions.cancel(world, craftId, uid, reason)
    STS.sim.actions.list(craft)
    STS.sim.actions.assignees(world, craft, type)   // [{ slot, label, available, reason }]
`slot` is where the action sits; a new component kind adds its own slot kind and type, and the menu picks it up.
