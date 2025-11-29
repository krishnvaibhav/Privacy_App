interface Props {
    value: string;
    onChange: (value: string) => void;
}

export default function SuburbSelector({ value, onChange }: Props) {
    return (
        <div>
            <label className="block text-sm font-medium">Suburb</label>
            <input
                required
                className="w-full border p-2 rounded"
                value={value}
                onChange={e => onChange(e.target.value)}
                placeholder="e.g. Downtown"
            />
        </div>
    );
}
