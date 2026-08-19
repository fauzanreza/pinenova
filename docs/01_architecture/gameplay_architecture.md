# Pinenova - Gameplay Architecture

## 1. Content taxonomy

Use explicit gameplay domains:

```text
terrain
vegetation
rocks
structures
buildings
furniture
vehicles
characters
items
resources
decorations
interactive_objects
effects
```

## 2. Definition, visual package, instance

Three concepts must remain separate.

### Definition

```text
vehicle.car.sedan.model_a
```

Describes behavior and references visuals.

### Visual package

```text
vehicles/cars/sedan/model_a/
```

Contains the complete visual representation:

- directional sprites;
- animation frames;
- state sprites;
- metadata.

### Instance

```text
entity_12345
```

Represents one occurrence in the world.

One definition can have many instances.

## 3. Capability-based behavior

Use capabilities:

```text
solid
interactable
sit
sleep
storage
door
harvestable
mineable
enterable
drivable
container
workstation
destructible
```

Example:

```text
furniture.chair.wood.basic
capabilities:
  solid
  sit
```

## 4. Static scenery

May be represented without a persistent entity when no state is needed.

Examples:

- decorative grass;
- distant tree;
- background rock.

## 5. Stateful entities

Must have an authoritative entity instance.

Examples:

- harvestable tree;
- chest;
- chair with occupancy state;
- door;
- vehicle;
- NPC.

## 6. Vehicles

Vehicle hierarchy:

```text
vehicle
└── type
    └── model
        └── variant
```

Example:

```text
vehicle.car.sedan.model_a.red
vehicle.car.sedan.model_a.blue

vehicle.motorcycle.street.model_b.black
```

A vehicle model should define:

- footprint;
- collision;
- directions;
- anchor;
- interaction points;
- entry/exit;
- movement capabilities;
- sounds;
- visual states.

## 7. Furniture

Recommended:

```text
furniture/
├── seating/
│   ├── chairs/
│   ├── sofas/
│   └── benches/
├── tables/
├── storage/
├── beds/
├── desks/
├── kitchen/
├── bathroom/
├── lighting/
└── office/
```

## 8. Buildings

A building is a compound gameplay object.

It may contain:

- footprint;
- walls;
- roof;
- doors;
- windows;
- interior;
- entrance;
- furniture;
- interaction points.

Do not force a fully interactive building into one giant sprite.

## 9. Object states

State belongs to gameplay, not filename convention alone.

Examples:

```text
door:
  closed -> open

tree:
  mature -> harvested -> regrowing

vehicle:
  parked -> occupied -> driving

chair:
  available -> occupied
```

The visual package provides the visuals for those states.
