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
    custom?: (value: any) => string | null; // Custom logic that returns an error message or null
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
            const error = rule.custom(value);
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
            label: t('hostName'),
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
    };
}


// ─── SERVER-SIDE VALIDATORS ────────────────────────────────────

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