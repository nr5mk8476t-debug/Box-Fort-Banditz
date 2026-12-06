# The shop loot list (AS4)

Blake's brief (2026-12-06): twelve shops in three tiers, and every piece of loot scraps into five raw materials:
**wood, metal, electronic, rubber, luxury**. Wood, metal, electronics and rubber are easy to find early; luxury is rare
in cheap shops and plentiful in the high-end ones. Cash value and scrap value are separate decisions.

Each shop is one file, `assets/src/shops/<shop>.py`. Build one with `assets/build.sh loot <shop>`.

## Rules for every item

- **Carry tier and size** (the longest side): pocket 0.15-0.30 m (drawn bigger than life so it reads), hands 0.3-0.6 m,
  heave 0.6-1.2 m, drag (the centrepieces) 1.2-2.6 m.
- **Triangles:** pocket up to 600, hands up to 1,200, heave up to 1,800, drag up to 4,500.
- **Scrap totals:** low shops: pocket 2, hands 4, heave 7, drag 12. Mid: 3, 5, 9, 15. High: 4, 6, 10, 18.
- **The materials must show:** brown grain is wood; grey-blue is metal; a screen, aerial, dial or cable is electronics;
  black or bright bendy stuff is rubber; gold, gems and velvet is luxury.
- **Goofy:** one joke per item where it fits (a face, a silly proportion, a label made of blocks). No readable text is
  possible yet, so jokes are shapes.
- **No real brands.** Parody names only.
- The item faces +X in its file, sits on the ground (z = 0) with its origin at the centre of its base, and is stable
  where it lies.

## Low-end shops

### screw_loose: SCREW LOOSE HARDWARE
| id | Name | Carry | Scraps into | Notes |
|---|---|---|---|---|
| timber_offcuts | TIMBER OFFCUTS | hands | wood 4 | A bundle of mismatched planks tied with string |
| toolbox | TOOLBOX | hands | metal 4 | Red metal toolbox, lid ajar, a spanner sticking out |
| box_of_hinges | BOX OF HINGES | pocket | metal 2 | A small open box spilling hinges and screws |
| power_drill | POWER DRILL | pocket | electronic 1, metal 1 | Chunky drill with a bent bit and a trailing cable |
| garden_hose | GARDEN HOSE | hands | rubber 4 | A green coil with a brass nozzle, one loop escaping |
| handy_little_ladder | THE HANDY LITTLE LADDER | drag | metal 7, wood 4, rubber 1 | Centrepiece. An absurdly long folding ladder (about 2.6 m, lying down), rubber feet, wonky rungs |

Already made and stocked here: traffic_cone.

### plug_and_pray: PLUG & PRAY REPAIRS
| id | Name | Carry | Scraps into | Notes |
|---|---|---|---|---|
| radio | WIRELESS RADIO | hands | electronic 3, wood 1 | Wood-sided radio, big dial, bent aerial |
| keyboard | KEYBOARD | hands | electronic 4 | Beige computer keyboard, a few keys missing, curly cable |
| circuit_board | CIRCUIT BOARD | pocket | electronic 2 | Green board with chips, capacitors and one burnt patch |
| cable_coil | CABLE COIL | pocket | electronic 1, rubber 1 | A coil of black cable with a plug on each end |
| smart_home_system | THE SMART HOME SYSTEM | drag | electronic 7, metal 5 | Centrepiece. Three microwaves stacked crooked, taped together, an aerial on top, one door hanging open |

Already made and stocked here: brick_phone, toaster, crt_tv.

### wheelie_dodgy: WHEELIE DODGY CYCLES
| id | Name | Carry | Scraps into | Notes |
|---|---|---|---|---|
| inner_tube | INNER TUBE | pocket | rubber 2 | A floppy black loop with a valve, folded over itself |
| bike_chain | BIKE CHAIN | pocket | metal 2 | A greasy chain in a heap |
| bike_light | BIKE LIGHT | pocket | electronic 2 | A fat lamp on a bracket; the lens glows at night |
| bike_wheel | BIKE WHEEL | hands | metal 2, rubber 2 | A wheel with spokes, buckled a little, lying flat |
| bike_frame | BIKE FRAME | heave | metal 7 | A bright frame with handlebars and no wheels |
| packing_crate | PACKING CRATE | heave | wood 7 | A slatted wooden crate with straw poking out |
| the_third_wheel | THE THIRD WHEEL | drag | metal 8, rubber 4 | Centrepiece. A tandem bicycle with THREE wheels in a row and two saddles, about 2.4 m long |

Already made and stocked here: tyre.

### off_your_rocker: OFF YOUR ROCKER
| id | Name | Carry | Scraps into | Notes |
|---|---|---|---|---|
| chair_feet | CHAIR FEET | pocket | rubber 2 | A handful of rubber furniture feet in a little bag or tray |
| flatpack_box | FLAT-PACK BOX | hands | wood 4 | A long flat cardboard box, corner burst, wooden panels and a peg sticking out |
| desk_lamp | DESK LAMP | hands | electronic 2, metal 2 | A bendy-necked lamp, drooping; the bulb glows at night |
| wooden_chair | WOODEN CHAIR | heave | wood 7 | A plain dining chair with one short leg |
| bookshelf | BOOKSHELF | heave | wood 7 | A small leaning bookcase with a few books left on it |
| slightly_haunted_recliner | THE SLIGHTLY HAUNTED RECLINER | drag | wood 6, metal 4, rubber 2 | Centrepiece. A hideous recliner (mustard and brown), footrest stuck out, with a faint ghostly glow from under the cushion and two eyes peeping from the gap |

Already made and stocked here: armchair, cuckoo_clock, award_trophy.

## Medium shops

### bass_and_disorder: BASS & DISORDER
| id | Name | Carry | Scraps into | Notes |
|---|---|---|---|---|
| audio_lead | AUDIO LEAD | pocket | rubber 2, electronic 1 | A coiled lead with two big jack plugs |
| drum_pad | DRUM PAD | hands | rubber 4, metal 1 | A round rubber practice pad on a stubby stand, with two sticks |
| mixer | MIXING DESK | hands | electronic 4, metal 1 | A slab of faders and knobs, one fader pinged off |
| guitar | GUITAR | hands | wood 4, metal 1 | An electric guitar with a silly pointy body, one string sprung |
| amplifier | AMPLIFIER | heave | electronic 6, metal 3 | A boxy amp, dials that go past 10, a glowing light |
| speaker_cabinet | SPEAKER CABINET | heave | wood 6, electronic 3 | A wooden cabinet with two speaker cones, one poked in |
| stealth_tuba | THE STEALTH EDITION TUBA | drag | metal 12, luxury 3 | Centrepiece. A giant brass tuba, about 1.8 m tall, standing on its bell or lying on its side |

### spin_and_sin: SPIN & SIN LAUNDRETTE
| id | Name | Carry | Scraps into | Notes |
|---|---|---|---|---|
| drive_belt | DRIVE BELT | pocket | rubber 3 | A ribbed rubber belt in a twisted loop |
| control_board | CONTROL BOARD | pocket | electronic 3 | A washer's control panel: a dial, three buttons, wires hanging off the back |
| door_seal | DOOR SEAL | hands | rubber 5 | A fat grey rubber ring from a washer door, one odd sock stuck in it |
| washer_motor | WASHER MOTOR | hands | metal 4, electronic 1 | A stubby motor with a pulley and copper windings showing |
| washer_drum | WASHER DRUM | heave | metal 9 | A shiny steel drum full of holes, with paddles inside |
| pallet | PALLET | heave | wood 9 | A wooden transport pallet, one board snapped |
| perfectly_balanced | THE PERFECTLY BALANCED WASHER | drag | metal 8, electronic 4, rubber 3 | Centrepiece. A washing machine tipped up on one corner mid-rock, door open, suds and a sock spilling out |

### board_silly: BOARD SILLY
| id | Name | Carry | Scraps into | Notes |
|---|---|---|---|---|
| skate_wheels | SKATE WHEELS | pocket | rubber 3 | Four bright wheels in a stack or a pack |
| skate_trucks | TRUCKS & BEARINGS | pocket | metal 3 | A pair of metal skateboard trucks |
| skate_deck | SKATE DECK | hands | wood 5 | A deck with no wheels, a zigzag painted on it |
| high_tops | HIGH-TOPS | hands | rubber 5 | One pair of huge chunky trainers, laces undone |
| light_up_helmet | LIGHT-UP HELMET | hands | electronic 3, rubber 2 | A skate helmet with a strip of lights that glows at night |
| the_commuter | THE COMMUTER | drag | wood 8, rubber 4, metal 3 | Centrepiece. A comically wide skateboard (about 2.2 m wide, 0.8 m long) on eight wheels |

### bolt_from_the_blue: BOLT FROM THE BLUE
| id | Name | Carry | Scraps into | Notes |
|---|---|---|---|---|
| wiring_loom | WIRING LOOM | pocket | electronic 3 | A tangle of coloured wires with connectors |
| controller | CONTROLLER BOX | hands | electronic 5 | A finned metal box with a row of sockets and a warning light |
| scooter_tyre | SCOOTER TYRE | hands | rubber 5 | A small fat tyre, standing or lying |
| scooter_motor | SCOOTER MOTOR | heave | metal 6, electronic 3 | A small engine block with a cylinder, fins and a dangling spark lead |
| body_panel | BODY PANEL | heave | metal 9 | A curved scooter front panel in bright blue with a headlamp hole and a dent |
| mid_life_crisis | THE MID-LIFE CRISIS | drag | metal 9, rubber 3, electronic 3 | Centrepiece. A tiny scooter with an absurdly large chrome exhaust, bigger than the scooter |

Already made and stocked here: oil_barrel.

## High-end shops

### ticked_off: TICKED OFF
| id | Name | Carry | Scraps into | Notes |
|---|---|---|---|---|
| pocket_watch | GOLD POCKET WATCH | pocket | luxury 3, metal 1 | A fat gold pocket watch on a chain, lid open |
| presentation_box | PRESENTATION BOX | pocket | wood 2, luxury 2 | A polished wooden watch box, open, velvet inside, empty |
| watch_winder | WATCH WINDER | hands | electronic 3, luxury 3 | A glass-fronted box with a watch on a turning drum and a little light |
| grandfather_clock | GRANDFATHER CLOCK | heave | wood 6, luxury 2, metal 2 | A short, fat longcase clock with a gold pendulum and a worried face |
| time_is_money | TIME IS MONEY | drag | luxury 12, metal 6 | Centrepiece. A giant gold wristwatch (the face about 1.3 m across) on a tilted display stand, jewels round the bezel |

Already made and stocked here: rolecks_watch.

### carat_and_run: CARAT & RUN
| id | Name | Carry | Scraps into | Notes |
|---|---|---|---|---|
| diamond_ring | DIAMOND RING | pocket | luxury 4 | A gold ring with a ridiculous oversized diamond, in an open ring box |
| pearl_necklace | PEARL NECKLACE | pocket | luxury 4 | A loop of fat pearls on a little bust or draped in a heap |
| gold_chain | GOLD CHAIN | pocket | luxury 3, metal 1 | A chunky chain with a huge medallion (a blank disc with a gem) |
| silver_candelabra | SILVER CANDELABRA | hands | luxury 3, metal 3 | A three-armed candelabra; the flames glow at night |
| display_lamp | DISPLAY LAMP | hands | electronic 4, metal 2 | A jeweller's spotlight on a brass arm; the lamp glows at night |
| diamond_pigeon | THE DIAMOND PIGEON | drag | luxury 18 | Centrepiece. An enormous gold pigeon (about 1.5 m tall), smug, with diamond eyes and a diamond in its beak, on a plinth |

### sofa_so_good: SOFA SO GOOD
| id | Name | Carry | Scraps into | Notes |
|---|---|---|---|---|
| premium_fittings | PREMIUM FITTINGS | pocket | luxury 2, metal 2 | A gold tap and two gold door handles on a velvet tray |
| sculptural_lamp | SCULPTURAL LAMP | hands | metal 3, electronic 3 | A pretentious twisty lamp; the shade glows at night |
| designer_chair | DESIGNER CHAIR | heave | wood 6, luxury 4 | An impractical chair: a huge curved back, a tiny seat, three legs |
| designer_cabinet | DESIGNER CABINET | heave | wood 7, luxury 3 | A glossy sideboard on spindly gold legs, with gold handles and one door ajar |
| the_executive_chair | THE EXECUTIVE CHAIR | drag | luxury 12, metal 6 | Centrepiece. A golden toilet on a red-carpeted plinth, lid up, with a velvet rope post beside it |

### rich_sounds: RICH SOUNDS, POOR DECISIONS
| id | Name | Carry | Scraps into | Notes |
|---|---|---|---|---|
| remote_control | REMOTE CONTROL | pocket | electronic 4 | A remote with far too many buttons and one big red one |
| acoustic_foam | ACOUSTIC FOAM | hands | rubber 6 | A stack of dark wedge-pattern foam tiles |
| projector | PROJECTOR | hands | electronic 6 | A cinema projector with a big lens that glows at night |
| gold_turntable | GOLD TURNTABLE | hands | luxury 3, metal 2, electronic 1 | A gold record deck with a black record and a tone arm |
| hifi_amp | VALVE AMPLIFIER | heave | electronic 7, luxury 3 | A posh amp with glowing glass valves on top and gold knobs |
| premium_speaker | PREMIUM SPEAKER | heave | wood 6, electronic 4 | A tall slim walnut speaker on spikes, gold rings round the cones |
| neighbour_remover | THE NEIGHBOUR REMOVER 9000 | drag | electronic 8, wood 6, rubber 4 | Centrepiece. A huge speaker (about 2 m tall): one enormous cone, a cracked window pane stuck in its grille, feet buckling |
