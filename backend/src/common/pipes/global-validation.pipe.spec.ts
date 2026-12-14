import { IsInt, IsString, Min } from 'class-validator';
import { AppException } from '../exceptions/app.exception';
import { ErrorCode } from '../enums/error-code.enum';
import { createGlobalValidationPipe } from './global-validation.pipe';

class SampleDto {
  @IsString()
  name!: string;

  @IsInt()
  @Min(1)
  count!: number;
}

describe('createGlobalValidationPipe', () => {
  const pipe = createGlobalValidationPipe();

  it('accepts valid payloads matching DTO schema', async () => {
    const result = (await pipe.transform(
      { name: 'EducareUs', count: 5 },
      { type: 'body', metatype: SampleDto },
    )) as SampleDto;

    expect(result).toBeInstanceOf(SampleDto);
    expect(result.name).toBe('EducareUs');
    expect(result.count).toBe(5);
  });

  it('rejects unknown DTO fields and formats structured VALIDATION_ERROR', async () => {
    await expect(
      pipe.transform(
        { name: 'EducareUs', count: 5, extraMaliciousField: true },
        { type: 'body', metatype: SampleDto },
      ),
    ).rejects.toThrow(AppException);

    try {
      await pipe.transform(
        { name: 'EducareUs', count: 0, unknownKey: 'abc' },
        { type: 'body', metatype: SampleDto },
      );
    } catch (error) {
      const appError = error as AppException;
      expect(appError.code).toBe(ErrorCode.VALIDATION_ERROR);
      expect(appError.getStatus()).toBe(400);
      expect(appError.errors.length).toBeGreaterThanOrEqual(2);
    }
  });
});
