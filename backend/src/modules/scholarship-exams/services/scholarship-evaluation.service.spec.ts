import { gradeObjectiveAnswer } from './scholarship-evaluation.service';
import {
  computeQuestionHash,
  deterministicShuffle,
  maskBankAccount,
  maskIfscCode,
  maskUpiId,
} from '../scholarship-exams.constants';

describe('Scholarship Evaluation Engine & Security Utilities', () => {
  it('grades MCQ_SINGLE correctly with positive and negative marking', () => {
    const q = {
      id: 'q1',
      questionType: 'MCQ_SINGLE',
      marks: 4,
      negativeMarks: 1,
      correctAnswerJson: null,
      options: [
        { id: 'o1', isCorrect: false },
        { id: 'o2', isCorrect: true },
      ],
    };

    expect(
      gradeObjectiveAnswer(
        q,
        {
          questionId: 'q1',
          selectedOptionIds: ['o2'],
          textAnswer: null,
          numericAnswer: null,
        },
        true,
        0.5,
      ),
    ).toEqual({
      attempted: true,
      isEvaluated: true,
      isCorrect: true,
      marksAwarded: 4,
    });

    expect(
      gradeObjectiveAnswer(
        q,
        {
          questionId: 'q1',
          selectedOptionIds: ['o1'],
          textAnswer: null,
          numericAnswer: null,
        },
        true,
        0.5,
      ),
    ).toEqual({
      attempted: true,
      isEvaluated: true,
      isCorrect: false,
      marksAwarded: -1,
    });

    expect(
      gradeObjectiveAnswer(
        q,
        {
          questionId: 'q1',
          selectedOptionIds: ['o1'],
          textAnswer: null,
          numericAnswer: null,
        },
        false,
        0.5,
      ).marksAwarded,
    ).toBe(0);
  });

  it('grades MCQ_MULTI requiring exact match of all correct options', () => {
    const q = {
      id: 'q2',
      questionType: 'MCQ_MULTI',
      marks: 5,
      negativeMarks: 1,
      correctAnswerJson: null,
      options: [
        { id: 'a', isCorrect: true },
        { id: 'b', isCorrect: true },
        { id: 'c', isCorrect: false },
      ],
    };

    expect(
      gradeObjectiveAnswer(
        q,
        {
          questionId: 'q2',
          selectedOptionIds: ['a', 'b'],
          textAnswer: null,
          numericAnswer: null,
        },
        true,
        1,
      ).isCorrect,
    ).toBe(true);

    expect(
      gradeObjectiveAnswer(
        q,
        {
          questionId: 'q2',
          selectedOptionIds: ['a'],
          textAnswer: null,
          numericAnswer: null,
        },
        true,
        1,
      ).isCorrect,
    ).toBe(false);
  });

  it('grades NUMERICAL questions with tolerance', () => {
    const q = {
      id: 'q3',
      questionType: 'NUMERICAL',
      marks: 3,
      negativeMarks: 0,
      correctAnswerJson: { value: 3.14, tolerance: 0.01 },
      options: [],
    };

    expect(
      gradeObjectiveAnswer(
        q,
        {
          questionId: 'q3',
          selectedOptionIds: [],
          textAnswer: null,
          numericAnswer: 3.145,
        },
        false,
        0,
      ).isCorrect,
    ).toBe(true);

    expect(
      gradeObjectiveAnswer(
        q,
        {
          questionId: 'q3',
          selectedOptionIds: [],
          textAnswer: null,
          numericAnswer: 3.5,
        },
        false,
        0,
      ).isCorrect,
    ).toBe(false);
  });

  it('flags DESCRIPTIVE responses for manual evaluation', () => {
    const q = {
      id: 'q4',
      questionType: 'DESCRIPTIVE',
      marks: 10,
      negativeMarks: 0,
      correctAnswerJson: null,
      options: [],
    };

    expect(
      gradeObjectiveAnswer(
        q,
        {
          questionId: 'q4',
          selectedOptionIds: [],
          textAnswer: 'Renewable energy reduces carbon emissions...',
          numericAnswer: null,
        },
        false,
        0,
      ),
    ).toEqual({
      attempted: true,
      isEvaluated: false,
      isCorrect: null,
      marksAwarded: 0,
    });
  });

  it('detects duplicate questions ignoring case and whitespace', () => {
    const h1 = computeQuestionHash('What is   2 + 2?', 'MCQ_SINGLE');
    const h2 = computeQuestionHash('what is 2 + 2?', 'MCQ_SINGLE');
    const h3 = computeQuestionHash('what is 2 + 2?', 'TRUE_FALSE');
    expect(h1).toBe(h2);
    expect(h1).not.toBe(h3);
  });

  it('masks sensitive bank account, IFSC, and UPI values safely', () => {
    expect(maskBankAccount('123456789012')).toBe('••••••••9012');
    expect(maskIfscCode('SBIN0001234')).toBe('SBIN••••34');
    expect(maskUpiId('student@okaxis')).toBe('st••••@okaxis');
  });

  it('produces reproducible deterministic shuffle per seed', () => {
    const items = ['a', 'b', 'c', 'd', 'e', 'f'];
    expect(deterministicShuffle(items, 'seed-1')).toEqual(
      deterministicShuffle(items, 'seed-1'),
    );
    expect(deterministicShuffle(items, 'seed-1').sort()).toEqual(
      [...items].sort(),
    );
  });
});
