# Pinenova — Task Protocol for AI Agents

## 1. Before Starting Any Task

```text
1. Read docs/00_project/README.md
2. Read docs/00_project/prd.md
3. Read docs/01_architecture/architecture.md
4. Read the domain-specific docs for your task
5. Read docs/12_ai_agent/agent_contract.md
```

## 2. Context Selection by Task Type

### Adding a new object type
```text
Read: prd, architecture, asset_architecture, asset_examples,
      gameplay_architecture, data_model, agent_contract
Modify: data/definitions/, src/assets/, possibly game systems
Validate: validate_assets.py, schema check
```

### Adding audio
```text
Read: architecture, audio_architecture, day_night, agent_contract
Modify: src/assets/audio/, audio system code
```

### Modifying movement/collision
```text
Read: architecture, movement, interaction, player, agent_contract
Modify: game/movement/, game/collision/
Test: movement validation, collision checks
```

### Working on save/load
```text
Read: save_architecture, serialization, data_model, agent_contract
Modify: game/save/, models/save.rs
Test: save/load round-trip
```

## 3. Task Completion Checklist

```text
[ ] Code compiles (cargo check)
[ ] TypeScript compiles (npx tsc --noEmit)
[ ] Asset validation passes (python validate_assets.py)
[ ] No architectural boundary violations
[ ] Documentation updated if needed
[ ] Content IDs are unique
[ ] Collision is data-driven (not hardcoded)
```

## 4. Reporting

Every task completion should report:
```text
Files changed: ...
Architecture impact: none / minor / major
Tests run: ...
Known limitations: ...
Follow-up needed: ...
```
