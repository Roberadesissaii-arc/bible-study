// Well-known verses for the games (Verse Builder, Which Book? and the Bible Board's "Which book?" column): one or two
// verses each, from across the whole Bible, so a game rarely deals the same verse twice. References only; the text
// always comes from the installed edition. The daily list (src/content/daily.ts) stays as it is, because it drives the
// verse of the day.
import { R, type Ref } from "@/lib/refs";

export const GAME_VERSES: Ref[] = [
  // the Law
  "Genesis 1:1", "Genesis 1:27", "Genesis 2:7", "Genesis 12:2", "Genesis 15:6", "Genesis 28:15", "Genesis 50:20",
  "Exodus 3:14", "Exodus 14:14", "Exodus 15:2", "Exodus 20:3", "Exodus 34:6",
  "Leviticus 19:18", "Numbers 6:24-25", "Numbers 23:19", "Deuteronomy 6:4-5", "Deuteronomy 31:6", "Deuteronomy 31:8",
  // history
  "Joshua 1:9", "Joshua 24:15", "Judges 6:12", "Ruth 1:16", "1 Samuel 3:10", "1 Samuel 16:7", "1 Samuel 17:47",
  "2 Samuel 22:31", "1 Kings 3:9", "1 Kings 19:12", "2 Kings 6:16", "1 Chronicles 16:34", "2 Chronicles 7:14",
  "Ezra 7:10", "Nehemiah 8:10", "Esther 4:14",
  // poetry and wisdom
  "Job 1:21", "Job 19:25", "Psalm 1:1-2", "Psalm 16:11", "Psalm 18:2", "Psalm 19:14", "Psalm 23:1", "Psalm 27:1",
  "Psalm 34:8", "Psalm 37:4", "Psalm 46:10", "Psalm 51:10", "Psalm 56:3", "Psalm 90:12", "Psalm 91:1", "Psalm 103:2",
  "Psalm 118:24", "Psalm 119:11", "Psalm 119:105", "Psalm 121:1-2", "Psalm 127:1", "Psalm 139:14", "Psalm 145:18",
  "Psalm 150:6", "Proverbs 1:7", "Proverbs 3:5-6", "Proverbs 4:23", "Proverbs 15:1", "Proverbs 16:3", "Proverbs 16:9",
  "Proverbs 17:17", "Proverbs 22:6", "Proverbs 27:17", "Ecclesiastes 3:1", "Ecclesiastes 12:13", "Song of Songs 8:7",
  // the prophets
  "Isaiah 6:8", "Isaiah 9:6", "Isaiah 26:3", "Isaiah 40:8", "Isaiah 40:31", "Isaiah 41:10", "Isaiah 43:2", "Isaiah 53:5",
  "Isaiah 55:8", "Jeremiah 1:5", "Jeremiah 17:7", "Jeremiah 29:11", "Jeremiah 33:3", "Lamentations 3:22-23",
  "Ezekiel 36:26", "Daniel 2:20", "Daniel 3:17", "Daniel 6:22", "Hosea 6:6", "Joel 2:13", "Joel 2:28", "Amos 5:24",
  "Obadiah 1:15", "Jonah 2:9", "Micah 6:8", "Nahum 1:7", "Habakkuk 2:14", "Habakkuk 3:18", "Zephaniah 3:17",
  "Haggai 2:9", "Zechariah 4:6", "Malachi 3:10",
  // the Gospels and Acts
  "Matthew 4:4", "Matthew 5:9", "Matthew 5:14", "Matthew 6:33", "Matthew 7:7", "Matthew 11:28", "Matthew 22:37",
  "Matthew 28:19", "Mark 1:15", "Mark 9:23", "Mark 10:45", "Mark 12:31", "Luke 1:37", "Luke 2:11", "Luke 6:31",
  "Luke 19:10", "John 1:1", "John 1:14", "John 3:16", "John 8:12", "John 10:11", "John 11:25", "John 13:34",
  "John 14:6", "John 14:27", "John 15:5", "Acts 1:8", "Acts 2:38", "Acts 4:12", "Acts 16:31", "Acts 20:35",
  // the letters and Revelation
  "Romans 3:23", "Romans 5:8", "Romans 6:23", "Romans 8:28", "Romans 10:9", "Romans 12:2", "Romans 15:13",
  "1 Corinthians 10:13", "1 Corinthians 13:13", "1 Corinthians 15:58", "2 Corinthians 5:17", "2 Corinthians 12:9",
  "Galatians 2:20", "Galatians 5:22-23", "Galatians 6:9", "Ephesians 2:8-9", "Ephesians 4:32", "Ephesians 6:10",
  "Philippians 1:21", "Philippians 4:6", "Philippians 4:13", "Colossians 3:2", "Colossians 3:23",
  "1 Thessalonians 5:16-18", "2 Thessalonians 3:3", "1 Timothy 4:12", "1 Timothy 6:6", "2 Timothy 1:7",
  "2 Timothy 3:16", "Titus 3:5", "Philemon 1:6", "Hebrews 4:12", "Hebrews 11:1", "Hebrews 12:1", "Hebrews 13:8",
  "James 1:5", "James 1:22", "James 4:8", "1 Peter 5:7", "2 Peter 3:9", "1 John 1:9", "1 John 4:8", "1 John 4:19",
  "2 John 1:6", "3 John 1:4", "Jude 1:24", "Revelation 3:20", "Revelation 21:4", "Revelation 22:13",
].map((s) => R(s));
