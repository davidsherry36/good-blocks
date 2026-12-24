-- Give default Good Blocks the pillow-ceramic architectural forms and logo glazes.
-- Only rewrite a row that still carries the previous default look.

update activities set shape = 'arch', color = '#7FD3B9' where slug = 'read' and custom = false and shape = 'arch' and color = '#7EBEA4';
update activities set shape = 'capsule', color = '#FC9F7E' where slug = 'call-friend' and custom = false and shape = 'capsule' and color = '#E8A090';
update activities set shape = 'pair', color = '#D4896E' where slug = 'parents' and custom = false and shape = 'double-block' and color = '#C4785A';
update activities set shape = 'wedge', color = '#E8C98A' where slug = 'creative-project' and custom = false and shape = 'prism' and color = '#D4A054';
update activities set shape = 'dome', color = '#D4896E' where slug = 'sauna' and custom = false and shape = 'dome' and color = '#C9896A';
update activities set shape = 'cube', color = '#9FDCD5' where slug = 'workout' and custom = false and shape = 'cube' and color = '#7EB8D4';
update activities set shape = 'steps', color = '#7FD3B9' where slug = 'walk' and custom = false and shape = 'step' and color = '#5E8F72';
update activities set shape = 'cylinder', color = '#B7D4C4' where slug = 'healthy' and custom = false and shape = 'cylinder' and color = '#6AA8A4';
update activities set shape = 'pillar', color = '#C1B1D8' where slug = 'invest' and custom = false and shape = 'monolith' and color = '#9A86B8';
update activities set shape = 'quarter', color = '#E8C98A' where slug = 'content' and custom = false and shape = 'wedge' and color = '#D4A054';
update activities set shape = 'capsule', color = '#B7D4C4' where slug = 'smoothie' and custom = false and shape = 'capsule' and color = '#6AA8A4';
update activities set shape = 'slab', color = '#D4896E' where slug = 'guitar' and custom = false and shape = 'bridge' and color = '#6B5344';
update activities set shape = 'l-block', color = '#A8B4D8' where slug = 'unplug' and custom = false and shape = 'l-block' and color = '#5C564E';
update activities set shape = 'cube', color = '#E8B0B4' where slug = 'text-friend' and custom = false and shape = 'cube' and color = '#E8A090';
update activities set shape = 'steps', color = '#E4D2B0' where slug = 'whatsapp-add' and custom = false and shape = 'step' and color = '#D8C4A0';
update activities set shape = 'arch', color = '#C1B1D8' where slug = 'whatsapp-post' and custom = false and shape = 'arch' and color = '#9A86B8';
update activities set shape = 'dome', color = '#7FD3B9' where slug = 'donate' and custom = false and shape = 'dome' and color = '#5E8F72';
update activities set shape = 'pair', color = '#FC9F7E' where slug = 'date' and custom = false and shape = 'double-block' and color = '#C4785A';

update activities set shape = 'pillar' where shape = 'monolith';
update activities set shape = 'slab' where shape = 'bridge';
update activities set shape = 'pair' where shape = 'double-block';
update activities set shape = 'steps' where shape = 'step';
update activities set shape = 'wedge' where shape = 'prism';
alter table activities alter column color set default '#9FDCD5';
