<?php

namespace App\Http\Controllers;

use App\Http\Requests\ProfileUpdateRequest;
use App\Notifications\WebPushNotification;
use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Redirect;
use Inertia\Inertia;
use Inertia\Response;

class ProfileController extends Controller
{
    /**
     * Display the user's profile form.
     */
    public function edit(Request $request): Response
    {
        return Inertia::render('Profile/Edit', [
            'mustVerifyEmail' => $request->user() instanceof MustVerifyEmail,
            'status' => session('status'),
        ]);
    }

    /**
     * Update the user's profile information.
     */
    public function update(ProfileUpdateRequest $request): RedirectResponse
    {
        $request->user()->fill($request->validated());

        if ($request->user()->isDirty('email')) {
            $request->user()->email_verified_at = null;
        }

        $request->user()->save();

        return Redirect::route('profile.edit');
    }

    /**
     * Delete the user's account.
     */
    public function destroy(Request $request): RedirectResponse
    {
        $request->validate([
            'password' => ['required', 'current_password'],
        ]);

        $user = $request->user();

        Auth::logout();

        $user->delete();

        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return Redirect::to('/');
    }

    public function subscribeToNotification(Request $request)
    {
        $user = $request->user();
        $user->updatePushSubscription($request->endpoint, $request->key, $request->token, $request->encoding);

        return response([
            'success' => true,
            'message' => 'Subscribed successfully',
        ]);
    }

    public function sendNotification(Request $request)
    {
        $data = $request->validate([
            'title' => ['required', 'string'],
            'message' => ['required', 'string', 'max:255'],
        ]);

        $request->user()->notify(new WebPushNotification($data['title'], $data['message']));
        return response([
            'success' => true,
            'message' => 'Notification has been sent successfully',
        ]);
    }
}
