self.addEventListener('push', function (event) {
    let notification = {};

    try {
        notification = event.data?.json() ?? {};
    } catch (e) {
        console.log('Notification not retrieved');
        notification = { title: 'Notification', body: event.data?.text() ?? '' };
    }

    event.waitUntil(
        self.registration.showNotification(notification?.title, {
            body: notification?.body,
            icon: notification?.icon,
            data: {
                url: notification.url
            },
            actions: notification.actions,
        })
    );
});

self.addEventListener('notificationClick', function (event) {
    event.notification.close();

    const notificationUrl = event.notification.data?.url ?? '/';

    event.waitUntil(
        self.clients.matchAll({ type: 'window', includeUncontrolled: true}).then(function (clientList) {
            for (const client of clientList) {
                if (client.url === notificationUrl && 'focus' in client) {
                    return client.focus();
                }
            }
            return self.clients.openWindow(notificationUrl);
        })
    );
})
