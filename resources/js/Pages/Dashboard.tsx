import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head } from '@inertiajs/react';
import {PageProps} from "@/types";
import {FormEvent, useState} from "react";

export default function Dashboard({ vapidKey, csrfToken}: PageProps<{vapidKey: string; csrfToken: string}>) {
    const [title, setTitle] = useState('');
    const [message, setMessage] = useState('');

    const urlBase64ToUint8Array = (publicKey: string)=> {
        const padding = '='.repeat((4 - (publicKey.length % 4)) % 4);
        const base64 = (publicKey + padding).replace(/-/g, '+').replace(/_/g, '/');
        const rawData = atob(base64);
        return Uint8Array.from([...rawData].map((c) => c.charCodeAt(0)));
    }

    const handleButtonClick = async () => {
        if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
            alert('Push notifications are not supported in this browser');
            return;
        }

        if (Notification.permission === 'denied') {
            alert('Notification permission is denied. Please allow notification in browser settings');
            return;
        }

        const permission = await Notification.requestPermission();
        if (permission !== 'granted') {
            alert('Notification permission is required to receive our alert');
            return;
        }

        await navigator.serviceWorker.register('/sw.js');
        const registration = await navigator.serviceWorker.ready;

        const contentEncoding = (PushManager.supportedContentEncodings ||['aesgcm'])[0];

        const subscription = await registration.pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey: urlBase64ToUint8Array(vapidKey),
        });

        const subscriptionJson = subscription.toJSON();
        const endpoint = subscriptionJson.endpoint;
        const p256dh = subscriptionJson.keys?.p256dh;
        const auth = subscriptionJson.keys?.auth;

        if (!endpoint || !p256dh || !auth) {
            throw new Error('Push notification payload is incomplete');
        }

        const subscriptionResponse = await fetch('/push/subscribe', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-CSRF-TOKEN': csrfToken,
            },
            body: JSON.stringify({
                endpoint,
                key: p256dh,
                token: auth,
                encoding: contentEncoding
            })
        });

        if (subscriptionResponse.ok) {
            alert('You have subscribed to push notification successfully');
        }
        else {
            alert('Subscription failed. Please try again later');
        }
    }

    const handleSendNotification = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();

        if (!message.trim() || !title.trim()) {
            alert('Please fill all values');
            return;
        }

        const messageResponse = await fetch('/push/send-message', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-CSRF-TOKEN': csrfToken,
            },
            body: JSON.stringify({ title, message}),
        });

        if (messageResponse.ok) {
            alert('Notification has been sent to the user successfully');
            setMessage('');
            setTitle('');
            return;
        }

        alert('Failed to send notification');
    }

    return (
        <AuthenticatedLayout
            header={
                <h2 className="text-xl font-semibold leading-tight text-gray-800">
                    Dashboard
                </h2>
            }
        >
            <Head title="Dashboard" />

            <div className="py-12">
                <div className="mx-auto max-w-7xl sm:px-6 lg:px-8">
                    <div className="overflow-hidden bg-white shadow-sm sm:rounded-lg">
                        <div className="p-6 text-gray-900">
                            You're logged in!
                        </div>

                        <button type="button"
                            className="bg-neutral-900 text-white p-3 ml-5 mb-5"
                            onClick={handleButtonClick}
                        >
                            Enable Notifications
                        </button>

                        <hr />

                        <form className="px-5 pb-5 mt-5 flex gap-3" onSubmit={handleSendNotification}>
                            <input
                                type="text"
                                value={title}
                                onChange={(e) => setTitle(e.target.value)}
                                placeholder="Notification Title"
                                className="border border-gray-300 rounded px-3 py-2 flex-1"
                            />
                            <input
                                type="text"
                                value={message}
                                onChange={(e) => setMessage(e.target.value)}
                                placeholder="Notification Message"
                                className="border border-gray-300 rounded px-3 py-2 flex-1"
                            />
                            <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded">Send Notification</button>
                        </form>
                    </div>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
