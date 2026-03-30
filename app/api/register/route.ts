import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import bcrypt from 'bcryptjs';

export async function POST(req: Request) {
    try {
        const body = await req.json();
        const { 
            email, 
            hostName, 
            phone, 
            street, 
            city, 
            zipCode, 
            country, 
            password 
        } = body;

        if (!email || !password || !hostName || !country || !city || !zipCode || !street) {
            return NextResponse.json(
                { error: 'Missing required fields' },
                { status: 400 }
            );
        }

        // Email validation
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            return NextResponse.json(
                { error: 'Invalid email format' },
                { status: 400 }
            );
        }

        // Phone validation (optional but must be valid if provided)
        if (phone) {
            const phoneRegex = /^[0-9+\s\(\)\-]+$/;
            if (!phoneRegex.test(phone)) {
                return NextResponse.json(
                    { error: 'Invalid phone format' },
                    { status: 400 }
                );
            }
        }

        // Password complexity validation
        const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9])(?=.*[!@#$%^&*(),.?":{}|<> \-_]).{8,}$/;
        if (!passwordRegex.test(password)) {
            return NextResponse.json(
                { error: 'Password does not meet complexity requirements' },
                { status: 400 }
            );
        }

        // Check if user already exists
        const existingUser = await prisma.user.findUnique({
            where: { email },
        });

        if (existingUser) {
            return NextResponse.json(
                { error: 'User already exists' },
                { status: 400 }
            );
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        // Create user and host profile in a transaction
        const result = await prisma.$transaction(async (tx) => {
            const user = await tx.user.create({
                data: {
                    email,
                    name: hostName,
                    password: hashedPassword,
                    role: 'QUIZ_HOST',
                },
            });

            const host = await tx.quizHost.create({
                data: {
                    userId: user.id,
                    phone: phone || null,
                    street: street || null,
                    city: city || null,
                    zipCode: zipCode || null,
                    country: country || null,
                },
            });

            return { user, host };
        });

        return NextResponse.json({ 
            message: 'User registered successfully',
            userId: result.user.id 
        });

    } catch (error: any) {
        console.error('Registration error:', error);
        return NextResponse.json(
            { error: 'Internal Server Error', details: error.message },
            { status: 500 }
        );
    }
}
