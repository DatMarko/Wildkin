# Wildkin creatures: design notes

Every creature in Wildkin is a wild animal of Thistledown. None of them is an object or an element with a face. Each one was designed the same way:

1. **Start from a real body plan.** A pangolin, a sloth, a newt, a flying squirrel, a caddisfly larva, a woodlouse, a hedgehog, a lungfish, a fennec fox, an eel, a deer, a moth.
2. **Give it one change that suits where it lives here.** Heat-soaking scales for a bakery yard, moss in the fur for an ivy wall, a stone case for quarry grit.
3. **Grow it the way that animal really grows.** Larvae become adults, kits become adults, adults keep growing in the right conditions. Every stage keeps the body plan, the palette and at least one feature of the stage before, so a line reads as one animal getting older.

The growth broth in the story does not invent anything. It speeds up changes each kind already goes through, which is why creatures grow in stages. In the game a creature grows when Ren merges it with another on a run: the merge stands in for the weeks of feeding the broth skips. When the other one is a different kind, the broth carries some of it across too, so the one that stays grows that kind's trait: an Embit's heat plates, a Mossling's moss and flowers, a Frillet's frill, a Breezel's gliding feathers, a Pebblit's stony knobs, a Cairnox's iron spikes, a Thistlehog's quills, a Reedfin's sail, a Solune's mane or a Tidewyrm's sea fin, in that kind's colours, with a few markings on its flank.

Every sprite was redrawn in version 5.1 so each head sits where that animal's would, with an eye big enough to read at the small sizes the team list uses.

All designs are original. None is traced, copied or adapted from any game, show or franchise. Sprites are 64 by 64 pixels, drawn in code from body plans in `js/bodies.js` (shapes and colour ramps) by `js/bodypaint.js` (shading and outline). Each line uses one small palette, a few colour ramps of three or four shades each. A test checks that every stage shares at least three of its main colours with the stage before.

## Dust pangolin: Embit, Cindrel, Kilnback. Sun

- **Ancestor:** a pangolin. Overlapping scales, a long tail, digging claws, eats ants and termites.
- **Habitat:** the bakery yard and the warm stones behind Marta's oven.
- **The local change:** dark scales that soak up heat. The seams glow orange when it is warm, the way hot charcoal does.
- **Embit** is a kit: round, short-legged, scales still soft.
- **Cindrel** is a young adult. It gets longer and quicker, with doubled front claws for digging into ant nests and a tail it can climb with.
- **Kilnback** is an old adult. In the hill country they grow heavy and slow, and the back plates thicken into a shell that stays hot for hours after dark. It uses that heat to crack termite mounds.

## Moss sloth: Mossling, Lichenclaw, Mossmantle. Moss

- **Ancestor:** a sloth, with grooved fur that real sloths share with algae.
- **Habitat:** the ivy on the Science Hall walls.
- **The local change:** moss grows in the grooves of its fur, feeds it a little sugar and hides it from birds.
- **Mossling** is a kit that hangs on and does little else.
- **Lichenclaw** is an adult. It has long hooked claws for holding a bough, and lichen has joined the moss.
- **Mossmantle** is a ground sloth, grown too heavy for trees. It sits back on its tail to pull down whole branches, and wears a thick mantle of moss and ferns. Moss sloths in the old stories looked like this.

## Reed newt: Frillet, Fennewt, Mirecrest. Brook

- **Ancestor:** a newt, which really does go through three life stages: a gilled water larva, a land-walking young adult and a water-living breeding adult.
- **Habitat:** the duck pond, which the lab sink drains into.
- **Frillet** is the larva, with feathery gills on its neck. It never leaves the water for long.
- **Fennewt** is the land stage. The gills shrink to frills, the legs get strong, and the belly turns orange as a warning: its skin tastes foul.
- **Mirecrest** goes back to the water, as old newts do. It grows a crest along its back and folds of skin on its sides that take in air, so it can stay under all day.

## Fluff glider: Breezel, Kitewing. Gale

- **Ancestor:** a flying squirrel or sugar glider. No wings: a fold of skin between front and back legs, and a flat tail to steer.
- **Habitat:** the meadow hedges.
- **Breezel** is a kit with a small skin fold. It glides the length of a bus and lands badly.
- **Kitewing** is the adult. The fold is wider than a door when spread, and it rides warm air off the lake for hours.

## Case beetle: Pebblit, Cobbleback. Stone

- **Ancestor:** a caddisfly larva, which glues grit into a tube around itself, and the beetle it might become.
- **Habitat:** the grit at the bottom of the quarry face.
- **Pebblit** is the larva, dragging its stone case.
- **Cobbleback** is the adult. Normal case beetles drop the case when they change. This one kept it, and the stones are now set into its shell. Its jaws crack limestone for the salt.

## Cave louse: Cairnox. Stone (does not grow)

- **Ancestor:** a woodlouse or pill bug. Plated back, many legs, rolls into a ball.
- **Habitat:** the quarry cave, where it eats whatever falls in.
- **Why it does not grow:** woodlice moult and get bigger, but their shape never changes. Cairnox is already full grown and the size of a wheelbarrow, crusted with stone and lichen. When it rolls up, it is a boulder.

## Burr hog: Thistlehog, Thornboar. Moss

- **Ancestor:** a hedgehog, crossed in spirit with the burrs it walks through.
- **Habitat:** under the meadow hedges.
- **The local change:** hooked spine tips, so seeds and burrs stick to it. It spreads plants wherever it goes.
- **Thistlehog** is the small form that rolls up when startled.
- **Thornboar** grows to the size of a wild pig. The long spines become a mane, seeds sprout in it, and it digs for roots with short tusks.

## Walking fish: Reedfin, Pikestrider. Brook

- **Ancestor:** a lungfish or mudskipper. Fins that can prop the body up, and lungs for short trips on land.
- **Habitat:** the banks of Millbrook.
- **Reedfin** climbs between pools on its front fins and breathes air for about twenty minutes.
- **Pikestrider** is what that line of fish could become. The fins have turned into four stout legs, and the jaw has grown long and full of needle teeth. It stalks the bank and lunges.

## Dawn fox: Solune, Dawnmane. Sun

- **Ancestor:** a fennec fox. Huge ears that let out heat.
- **Habitat:** the edge of the Old Grove at sunrise.
- **Solune** is a young fox that basks at dawn and hunts in the full sun, when other animals hide.
- **Dawnmane** is the adult, on long legs that let it see over the meadow grass, with a ruff of hollow, shiny hairs. At sunrise it flashes like a mirror.

## Lantern eel: Tidewyrm. Brook (does not grow)

- **Ancestor:** an eel, with the light organs of a deep-sea fish.
- **Habitat:** the deep middle of the lake. It is already an old adult the length of a canoe.
- **The local change:** a row of lights down its back that draw small fish up from the dark.

## The grove stag: Elderbark. Moss (legend, does not grow)

- **Ancestor:** a deer.
- **The myth:** the town calls it the Keeper of the Old Grove. Grove stags keep their antlers for life. The antlers grow bark, come into leaf every spring, and small birds nest in them.
- **Why it is here:** it drinks from the spring under the old oak, and the broth reached the spring. It is very old and was never going to change. It is simply awake and stronger than it should be.

## The lantern moth: Lumoth. Gale (legend, does not grow)

- **Ancestor:** a moth, especially the kinds that spend years underground as pupae.
- **The myth:** lantern moths spend decades as pupae under Lantern Hill. People say the hill lights itself on the nights they come out.
- **Why it is here:** the broth soaked down to where it was sleeping and woke it early. Its wings give off a soft green light, and it flies straight to the brightest light it can find, which is why every lamp on the hill is lit.
