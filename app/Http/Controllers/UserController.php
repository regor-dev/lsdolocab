<?php

namespace App\Http\Controllers;

use App\Http\Requests\User\StoreUserRequest;
use App\Http\Requests\User\UpdateUserRequest;
use App\Models\User;
use App\Services\ImageOptimizationService;
use App\Services\UserService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response as HttpResponse;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;
use Illuminate\Filesystem\FilesystemAdapter;

class UserController extends Controller
{
    public function __construct(
        protected UserService $userService,
        protected ImageOptimizationService $imageService,
    ) {}

    /**
     * Display a listing of users eager-loading pivot roles.
     */
    public function index(Request $request): Response
    {
        $filters = $request->only(['search', 'role']);
        $users = $this->userService->getPaginatedUsers($filters);

        return Inertia::render('user/index', [
            'users' => $users,
            'filters' => $filters,
            'roles' => $this->userService->getAllRoles(),
        ]);
    }

    /**
     * Serve the stored data-URI avatar as a real, browser-cacheable image so the
     * list page doesn't embed multi-MB base64 strings in every Inertia response.
     * Also serves files from the public disk when $user->img is a disk path.
     */
    public function avatar(Request $request, User $user): HttpResponse
    {
        // Legacy base64 data-URI format
        if ($user->img && preg_match('#^data:(image/(?:jpeg|png|webp));base64,(.+)$#s', $user->img, $m)) {
            $response = response('', 200, [
                'Content-Type' => $m[1],
                'Cache-Control' => 'private, max-age=86400',
                'X-Content-Type-Options' => 'nosniff',
            ])->setEtag(md5($user->id.'|'.$user->updated_at?->timestamp));

            if ($response->isNotModified($request)) {
                return $response; // 304, no decoding
            }

            return $response->setContent(base64_decode($m[2]));
        }

        // Disk path format (stored via ImageOptimizationService)
     /** @var FilesystemAdapter $disk */
        $disk = Storage::disk('public');

        if ($user->img && $disk->exists($user->img)) {
            $file = $disk->get($user->img);
            $mimeType = $disk->mimeType($user->img);

            $response = response($file, 200, [
                'Content-Type' => $mimeType,
                'Cache-Control' => 'private, max-age=86400',
                'X-Content-Type-Options' => 'nosniff',
            ])->setEtag(md5($user->id.'|'.$user->updated_at?->timestamp));

            if ($response->isNotModified($request)) {
                return $response; // 304
            }

            return $response;
        }

        abort(404);
    }

    /**
     * Show the form for creating a new user.
     */
    public function create(): Response
    {
        return Inertia::render('user/create', [
            'roles' => $this->userService->getAllRoles(),
        ]);
    }

    /**
     * Store a newly created user and attach pivot roles.
     */
    public function store(StoreUserRequest $request): RedirectResponse
    {
        $validated = $request->validated();

        if ($request->hasFile('image')) {
            try {
                $validated['img'] = $this->imageService->store($request->file('image'), 'avatars');
            } catch (\Throwable $e) {
                // Image processing never blocks account creation.
            }
        }

        $this->userService->createUser($validated);

        return redirect()->route('user.index')
            ->with('success', 'User created successfully.');
    }

    /**
     * Display the specified user with roles.
     */
    public function show(User $user): Response
    {
        return Inertia::render('user/show', [
            'user' => $this->userService->getUserWithRoles($user),
        ]);
    }

    /**
     * Show the form for editing the specified user.
     */
    public function edit(User $user): Response
    {
        return Inertia::render('user/edit', [
            'user' => $this->userService->getUserWithRoles($user),
            'roles' => $this->userService->getAllRoles(),
        ]);
    }

    /**
     * Update user details and sync pivot roles.
     */
    public function update(UpdateUserRequest $request, User $user): RedirectResponse
    {
        $validated = $request->validated();

        if ($request->hasFile('image')) {
            try {
                if ($user->img && Storage::disk('public')->exists($user->img)) {
                    Storage::disk('public')->delete($user->img);
                }

                $validated['img'] = $this->imageService->store($request->file('image'), 'avatars');
            } catch (\Throwable $e) {
                // Image processing never blocks profile updates.
            }
        } elseif ($request->boolean('remove_image')) {
            if ($user->img && Storage::disk('public')->exists($user->img)) {
                Storage::disk('public')->delete($user->img);
            }

            $validated['img'] = null;
        }

        $this->userService->updateUser($user, $validated);

        return redirect()->route('user.index')
            ->with('success', 'User updated successfully.');
    }

    /**
     * Remove the specified user from storage.
     */
    public function destroy(User $user): RedirectResponse
    {
        $this->userService->deleteUser($user);

        return redirect()->route('user.index')
            ->with('success', 'User deleted successfully.');
    }
}
