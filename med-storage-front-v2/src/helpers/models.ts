export interface User {
    _id: string;
    name: string;
    email: string;
    institution: string;
    country: string;
    city?: string;
    lattes?: string;
    role: 'admin' | 'user';
}

export interface ExamType {
    _id: string;
    name: string;
}

export interface ImageType extends ExamType {
    description: string;
    requiredData: string[];
    optionalData?: string[];
}

export interface DatabaseSummary {
    _id: string;
    name: string;
    description: string;
    imageQuality: number[];
    examType: ExamType | null;
    imageType: ImageType | null;
    images?: object[];
    url?: string;
    path?: string;
}

export interface DatabaseRequest extends Omit<DatabaseSummary, '_id' | 'images' | 'examType' | 'imageType'> {
    examType: string;
    imageType: string;
}

export interface Solicitation {
    _id: string;
    type: 'newUser' | 'newDatabase';
    status: 'pending' | 'accepted' | 'rejected';
    data: Omit<User, '_id' | 'role'> | DatabaseRequest;
}
