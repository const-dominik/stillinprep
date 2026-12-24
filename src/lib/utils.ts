export const toggleArrayItem = <T>(item: T, arr: T[]): T[] => {
    if (arr.includes(item)) {
        return arr.filter((i) => i !== item);
    }
    return [...arr, item];
};

export const capitalize = (str: string) => str[0].toUpperCase() + str.slice(1);

export const shuffle = <T>(arr: Array<T>) =>
    arr
        .map((item) => [Math.random(), item] as const)
        .toSorted(([a], [b]) => a - b)
        .map(([, item]) => item);
