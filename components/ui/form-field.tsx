type FormFieldProps = {
    label: string;
    placeholder?: string;
    type?: string;
    defaultValue?: string;
};

export default function FormField({ label, placeholder, type = "text", defaultValue }: FormFieldProps) {
    return (
        <label className="block">
            <span className="mb-1.5 block text-sm font-semibold text-ink">{label}</span>
            <input className="input" type={type} placeholder={placeholder} defaultValue={defaultValue} />
        </label>
    );
}
