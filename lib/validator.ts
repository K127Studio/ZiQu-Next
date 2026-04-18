/**
 * Centralized validation utility for ZiQu forms.
 * Supports localized error messages, common validation rules,
 * and reusable presets for Login/Register flows.
 */

// ─── CORE TYPES ────────────────────────────────────────────────

export interface ValidationRule {
    required?: boolean;
    isNumber?: boolean;
    minLength?: number;
    maxLength?: number;
    isEmail?: boolean;
    allowedMimeTypes?: string[];
    allowedExtensions?: string[];
    label: string; // The translated field name
    custom?: (value: any, allData?: Record<string, any>) => string | null;
}

export type ValidationSchema = Record<string, ValidationRule>;

export interface ValidationResult {
    isValid: boolean;
    errors: string[];
}

// ─── EMAIL REGEX ───────────────────────────────────────────────

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// ─── PASSWORD STRENGTH ─────────────────────────────────────────
// At least 8 chars, 1 upper, 1 lower, 1 digit, 1 special
const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^a-zA-Z\d]).{8,}$/;

// ─── MAIN VALIDATOR ────────────────────────────────────────────

/**
 * Validates a data object against a schema.
 * @param schema The validation rules
 * @param data The form data
 * @param tCommon The translation function for the 'Common' namespace
 * @returns An object containing the validity and a list of localized error messages
 */
export function validateForm(
    schema: ValidationSchema,
    data: Record<string, any>,
    tCommon: any
): ValidationResult {
    const errors: string[] = [];
    for (const [field, rule] of Object.entries(schema)) {
        const value = data[field];
        const label = rule.label;

        // 1. Required Check
        if (rule.required) {
            const isMissing = 
                value === undefined || 
                value === null || 
                value === "" || 
                (typeof value === 'string' && value.trim() === "");
            
            if (isMissing) {
                errors.push(`${label} ${tCommon('isMissing')}`);
                continue; // Skip further checks for this field if missing
            }
        }

        // 2. Number Check
        if (rule.isNumber && value !== undefined && value !== null && value !== "") {
            const num = Number(value);
            if (isNaN(num)) {
                errors.push(`${label} ${tCommon('mustBeNumber')}`);
            }
        }

        // 3. Email Format Check
        if (rule.isEmail && typeof value === 'string' && value.length > 0) {
            if (!EMAIL_REGEX.test(value)) {
                errors.push(`${label} ${tCommon('invalidFormat')}`);
            }
        }

        // 4. MinLength Check
        if (rule.minLength && typeof value === 'string' && value.length < rule.minLength) {
            errors.push(`${label} ${tCommon('tooShort', { min: rule.minLength })}`);
        }

        // 5. MaxLength Check
        if (rule.maxLength && typeof value === 'string' && value.length > rule.maxLength) {
            errors.push(`${label} ${tCommon('tooLong', { max: rule.maxLength })}`);
        }

        // 6. File Check (MIME & Extensions)
        if (value instanceof File) {
            // Check MIME Type
            if (rule.allowedMimeTypes && rule.allowedMimeTypes.length > 0) {
                const isValidMime = rule.allowedMimeTypes.some(mime => {
                    if (mime.endsWith('/*')) {
                        const typeGroup = mime.split('/')[0];
                        return value.type.startsWith(`${typeGroup}/`);
                    }
                    return value.type === mime;
                });
                if (!isValidMime) {
                    errors.push(`${label} has an invalid format.`);
                }
            }

            // Check File Extension
            if (rule.allowedExtensions && rule.allowedExtensions.length > 0) {
                const fileName = value.name.toLowerCase();
                const isValidExt = rule.allowedExtensions.some(ext => fileName.endsWith(ext.toLowerCase()));
                if (!isValidExt) {
                    errors.push(`${label} has an invalid extension.`);
                }
            }
        }

        // 7. Custom Validator
        if (rule.custom) {
            const error = rule.custom(value, data);
            if (error) {
                errors.push(error);
            }
        }
    }

    return {
        isValid: errors.length === 0,
        errors
    };
}


// ─── LOGIN SCHEMA BUILDER ──────────────────────────────────────

/**
 * Login validation schema. 
 * Uses the Login translation namespace for field labels.
 */
export function buildLoginSchema(t: (key: string) => string): ValidationSchema {
    return {
        email: {
            required: true,
            isEmail: true,
            label: t('email'),
        },
        password: {
            required: true,
            minLength: 1,
            label: t('password'),
        },
    };
}


// ─── REGISTER SCHEMA BUILDER ───────────────────────────────────

/**
 * Register validation schema.
 * Uses the Register translation namespace for field labels.
 */
export function buildRegisterSchema(t: (key: string) => string): ValidationSchema {
    return {
        email: {
            required: true,
            isEmail: true,
            label: t('email'),
        },
        name: {
            required: true,
            minLength: 2,
            label: t('name'),
        },
        country: {
            required: true,
            label: t('country'),
        },
        street: {
            required: true,
            minLength: 5,
            label: t('street'),
        },
        city: {
            required: true,
            minLength: 2,
            label: t('city'),
        },
        zipCode: {
            required: true,
            minLength: 5,
            maxLength: 10,
            label: t('zipCode'),
        },
        password: {
            required: true,
            minLength: 8,
            label: t('password'),
            custom: (value: string) => {
                if (value && !PASSWORD_REGEX.test(value)) {
                    return t('passwordTooWeak');
                }
                return null;
            }
        },
        confirmPassword: {
            required: true,
            label: t('confirmPassword'),
            custom: (value: any, allData: any) => {
                if (value !== allData.password) {
                    return t('passwordsDoNotMatch');
                }
                return null;
            }
        }
    };
}


// ─── QUIZ SCHEMA BUILDER ───────────────────────────────────────

/**
 * Quiz validation schema for top-level fields.
 */
export function buildQuizSchema(t: (key: string, params?: any) => string): ValidationSchema {
    return {
        title: {
            required: true,
            minLength: 3,
            label: t('quizTitle'),
        },
        questionDuration: {
            required: true,
            isNumber: true,
            label: t('questionDuration'),
            custom: (value: any) => {
                const num = Number(value);
                if (num <= 10) {
                    return `${t('questionDuration')} must be greater than 10.`;
                }
                return null;
            }
        },
        themeId: {
            required: false,
            label: t('quizTheme'),
        }
    };
}


// ─── SERVER-SIDE VALIDATORS ────────────────────────────────────

/**
 * Server-side quiz validation.
 * Returns an array of error messages or an empty array if valid.
 */
export function validateQuizServer(data: {
    title?: string;
    questionDuration?: number;
    themeId?: string;
    questions?: any[];
}): string[] {
    const errors: string[] = [];

    if (!data.title || data.title.trim().length < 3) {
        errors.push("TITLE_TOO_SHORT");
    }
    if (!data.questionDuration || data.questionDuration <= 10) {
        errors.push("DURATION_TOO_SHORT");
    }
    // themeId is optional (Default Theme)
    /*
    if (!data.themeId) {
        errors.push("THEME_REQUIRED");
    }
    */
    if (!data.questions || data.questions.length === 0) {
        errors.push("MIN_ONE_QUESTION");
    } else {
        data.questions.forEach((q, index) => {
            const qNum = index + 1;
            if (!q.text || q.text.trim() === "") {
                errors.push(`QUESTION_${qNum}_TEXT_REQUIRED`);
            }
            if (!q.type) {
                errors.push(`QUESTION_${qNum}_TYPE_REQUIRED`);
            }
            if (!q.scoringType) {
                errors.push(`QUESTION_${qNum}_SCORING_REQUIRED`);
            }
            if (!q.answers || q.answers.length === 0) {
                errors.push(`QUESTION_${qNum}_NO_ANSWERS`);
            } else {
                const hasAtLeastOneAnswer = q.answers.some((a: any) => a.text && a.text.trim() !== "");
                if (!hasAtLeastOneAnswer) {
                    errors.push(`QUESTION_${qNum}_AT_LEAST_ONE_ANSWER_REQUIRED`);
                }
            }
        });
    }

    return errors;
}

/**
 * Server-side login validation (no i18n needed — returns error codes).
 * Returns null if valid, an error code string if not.
 */
export function validateLoginServer(data: { email?: string; password?: string }): string | null {
    if (!data.email || typeof data.email !== 'string' || data.email.trim() === '') {
        return 'MISSING_EMAIL';
    }
    if (!EMAIL_REGEX.test(data.email)) {
        return 'INVALID_EMAIL';
    }
    if (!data.password || typeof data.password !== 'string' || data.password.trim() === '') {
        return 'MISSING_PASSWORD';
    }
    return null;
}

/**
 * Server-side register validation.
 * Returns null if valid, an error code string if not.
 */
export function validateRegisterServer(data: {
    email?: string;
    name?: string;
    password?: string;
}): string | null {
    if (!data.email || typeof data.email !== 'string' || data.email.trim() === '') {
        return 'MISSING_EMAIL';
    }
    if (!EMAIL_REGEX.test(data.email)) {
        return 'INVALID_EMAIL';
    }
    if (!data.name || typeof data.name !== 'string' || data.name.trim().length < 2) {
        return 'MISSING_NAME';
    }
    if (!data.password || typeof data.password !== 'string') {
        return 'MISSING_PASSWORD';
    }
    if (!PASSWORD_REGEX.test(data.password)) {
        return 'WEAK_PASSWORD';
    }
    return null;
}