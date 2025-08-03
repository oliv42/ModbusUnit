import { SerialPort } from "serialport";

interface UsbPort {
    path: string;
    manufacturer: string;
    isAvailable: boolean;
    namePort: string;
}

const isUsbPort = (port: unknown): port is UsbPort => {
    return (
        typeof port === "object" &&
        port !== null &&
        "path" in port &&
        "manufacturer" in port &&
        typeof port.manufacturer === "string" &&
        port.manufacturer !== undefined
    );
};

export default async function availablePortsRTU() {
    let namePort = "";
    const listOfPortsAll = await SerialPort.list();

    const listOfPortsUsb = listOfPortsAll.filter(isUsbPort).map((port, index) => {
        if (port.path.length > 6) {
            namePort = `PORT ${index + 1}`;
        } else {
            namePort = port.path;
        }

        return {
            path: port.path,
            manufacturer: port.manufacturer,
            isAvailable: false,
            namePort: namePort,
        };
    });

    const isPortAvailable = (path: string): Promise<boolean> => {
        return new Promise((resolve) => {
            const port = new SerialPort({
                path,
                baudRate: 9600,
                autoOpen: false,
            });

            const handleError = (err: Error) => {
                console.error(`❌ Port error on ${path}:`, err.message);
                cleanup();
                resolve(false);
            };

            const handleOpen = () => {
                console.log(`✅ Port ${path} is available`);
                cleanup();
                port.close();
                resolve(true);
            };

            const cleanup = () => {
                port.off("error", handleError);
                port.off("open", handleOpen);
            };

            port.on("error", handleError);
            port.on("open", handleOpen);

            port.open();
        });
    };

    const listOfPortsAvailable = listOfPortsUsb.map(async (port) => {
        return {
            ...port,
            isAvailable: await isPortAvailable(port.path),
        };
    });

    return await Promise.all(listOfPortsAvailable);
}
