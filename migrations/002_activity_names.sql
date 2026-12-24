update activities
set name = 'Chip away at a creative project',
    short_name = 'Creative Project'
where slug = 'creative-project'
  and name <> 'Chip away at a creative project';
