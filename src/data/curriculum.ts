import { GRADE6_TOPICS_PART1 } from './grade6Part1';
import { GRADE6_TOPICS_PART2 } from './grade6Part2';
import { GRADE8_CHAPTERS_PART1 } from './grade8Part1';
import { GRADE8_CHAPTERS_PART2 } from './grade8Part2';
import { TopicChapter } from '../types/curriculum';

export const GRADE6_CURRICULUM: TopicChapter[] = [
  ...GRADE6_TOPICS_PART1,
  ...GRADE6_TOPICS_PART2,
];

export const GRADE8_CURRICULUM: TopicChapter[] = [
  ...GRADE8_CHAPTERS_PART1,
  ...GRADE8_CHAPTERS_PART2,
];
