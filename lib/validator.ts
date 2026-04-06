/**
 * Centered validation utility for ZiQu forms.
 * Supports localized error messages and common validation rules.
 */

export interface ValidationRule {
    required?: boolean;
    isNumber?: boolean;
    minLength?: number;
    allowedMimeTypes?: string[]; // Es. ['image/*', 'video/mp4']
    allowedExtensions?: string[]; // Es. ['.jpg', '.png', '.mp4']
    label: string; // The translated field name
    custom?: (value: any) => string | null; // Optional: custom logic that returns an error message or null
}

export type ValidationSchema = Record<string, ValidationRule>;

export interface ValidationResult {
    isValid: boolean;
    errors: string[];
}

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

        // 3. MinLength Check
        if (rule.minLength && typeof value === 'string' && value.length < rule.minLength) {
            errors.push(`${label} is too short (min ${rule.minLength})`);
        }

        // 4. File Check (MIME & Extensions)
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

        // 5. Custom Validator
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