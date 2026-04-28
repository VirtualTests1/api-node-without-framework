// 邮箱格式验证
export function isValidEmail(email) {
    if (!email || typeof email !== 'string') return false;
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
}

// 非空验证
export function isNotEmpty(value) {
    if (value === null || value === undefined) return false;
    if (typeof value === 'string') return value.trim().length > 0;
    return true;
}

// 验证用户创建请求体
export function validateUserCreate(body) {
    const errors = [];
    
    if (!isNotEmpty(body?.name)) {
        errors.push('name 字段不能为空');
    }
    
    if (!isNotEmpty(body?.email)) {
        errors.push('email 字段不能为空');
    } else if (!isValidEmail(body.email)) {
        errors.push('email 格式不正确');
    }
    
    return {
        isValid: errors.length === 0,
        errors
    };
}

// 验证用户更新请求体
export function validateUserUpdate(body) {
    const errors = [];
    
    // 如果提供了 email，则验证格式
    if (body?.email !== undefined && body.email !== null) {
        if (!isNotEmpty(body.email)) {
            errors.push('email 字段不能为空');
        } else if (!isValidEmail(body.email)) {
            errors.push('email 格式不正确');
        }
    }
    
    // 如果提供了 name，则验证非空
    if (body?.name !== undefined && body.name !== null) {
        if (!isNotEmpty(body.name)) {
            errors.push('name 字段不能为空');
        }
    }
    
    return {
        isValid: errors.length === 0,
        errors
    };
}
