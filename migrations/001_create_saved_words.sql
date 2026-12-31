create table if not exists saved_words (
  owner_sub text not null,
  lemma text not null,
  chinese text not null,
  phonetic text not null,
  sentence text not null,
  saved_at timestamptz not null default now(),
  primary key (owner_sub, lemma)
);
