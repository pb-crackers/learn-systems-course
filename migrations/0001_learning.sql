CREATE TABLE learner (
  subject TEXT PRIMARY KEY,
  generation INTEGER NOT NULL DEFAULT 0 CHECK (generation >= 0),
  revision INTEGER NOT NULL DEFAULT 0 CHECK (revision >= 0),
  mode TEXT CHECK (mode IN ('guided', 'recall', 'compose')),
  cursor_lesson TEXT,
  cursor_section TEXT,
  cursor_at INTEGER CHECK (cursor_at >= 0),
  CHECK ((cursor_lesson IS NULL) = (cursor_section IS NULL) AND
         (cursor_lesson IS NULL) = (cursor_at IS NULL)),
  UNIQUE (subject, generation)
) STRICT;

CREATE TABLE lesson (
  subject TEXT NOT NULL,
  generation INTEGER NOT NULL,
  lesson_id TEXT NOT NULL,
  completed INTEGER NOT NULL CHECK (completed IN (0, 1)),
  completed_at TEXT,
  quiz_passed INTEGER CHECK (quiz_passed IN (0, 1)),
  quiz_passed_at TEXT,
  quiz_attempts INTEGER CHECK (quiz_attempts >= 0),
  PRIMARY KEY (subject, generation, lesson_id),
  FOREIGN KEY (subject, generation) REFERENCES learner(subject, generation) ON UPDATE CASCADE ON DELETE CASCADE
) STRICT;

CREATE TABLE exercise (
  subject TEXT NOT NULL,
  generation INTEGER NOT NULL,
  lesson_id TEXT NOT NULL,
  position INTEGER NOT NULL CHECK (position >= 0),
  exercise_id TEXT NOT NULL,
  PRIMARY KEY (subject, generation, lesson_id, position),
  FOREIGN KEY (subject, generation, lesson_id) REFERENCES lesson ON UPDATE CASCADE ON DELETE CASCADE
) STRICT;

CREATE TABLE attempt (
  subject TEXT NOT NULL,
  generation INTEGER NOT NULL,
  event_id TEXT NOT NULL,
  lesson_id TEXT NOT NULL,
  question_id TEXT NOT NULL,
  answered_at INTEGER NOT NULL CHECK (answered_at >= 0),
  correct INTEGER NOT NULL CHECK (correct IN (0, 1)),
  choice INTEGER NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('inline', 'exit', 'review', 'explain')),
  response TEXT,
  feedback TEXT,
  CHECK ((kind = 'explain' AND choice = -1) OR (kind <> 'explain' AND choice BETWEEN 0 AND 31)),
  PRIMARY KEY (subject, generation, event_id),
  FOREIGN KEY (subject, generation) REFERENCES learner(subject, generation) ON UPDATE CASCADE ON DELETE CASCADE
) STRICT;

CREATE TABLE lab (
  subject TEXT NOT NULL,
  generation INTEGER NOT NULL,
  lab_id TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('queued', 'started', 'complete')),
  updated_at INTEGER NOT NULL CHECK (updated_at >= 0),
  PRIMARY KEY (subject, generation, lab_id),
  FOREIGN KEY (subject, generation) REFERENCES learner(subject, generation) ON UPDATE CASCADE ON DELETE CASCADE
) STRICT;

CREATE TABLE check_item (
  subject TEXT NOT NULL,
  generation INTEGER NOT NULL,
  item_id TEXT NOT NULL,
  checked INTEGER NOT NULL CHECK (checked IN (0, 1)),
  PRIMARY KEY (subject, generation, item_id),
  FOREIGN KEY (subject, generation) REFERENCES learner(subject, generation) ON UPDATE CASCADE ON DELETE CASCADE
) STRICT;

CREATE TABLE note (
  subject TEXT NOT NULL,
  generation INTEGER NOT NULL,
  note_id TEXT NOT NULL,
  body TEXT NOT NULL CHECK (length(body) <= 16000),
  PRIMARY KEY (subject, generation, note_id),
  FOREIGN KEY (subject, generation) REFERENCES learner(subject, generation) ON UPDATE CASCADE ON DELETE CASCADE
) STRICT;
