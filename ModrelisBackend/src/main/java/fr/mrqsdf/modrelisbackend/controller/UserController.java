package fr.mrqsdf.modrelisbackend.controller;

import fr.mrqsdf.modrelisbackend.dto.info.ApiInfo;
import fr.mrqsdf.modrelisbackend.dto.info.ApiResponse;
import fr.mrqsdf.modrelisbackend.dto.info.Info;
import fr.mrqsdf.modrelisbackend.dto.user.CreateUserDTO;
import fr.mrqsdf.modrelisbackend.dto.user.UpdateUserDTO;
import fr.mrqsdf.modrelisbackend.dto.user.UserDTO;
import fr.mrqsdf.modrelisbackend.service.UserService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/users")
class UserController {
    private final UserService userService;

    UserController(UserService userService) {
        this.userService = userService;
    }

    @GetMapping
    public ResponseEntity<List<UserDTO>> getAllUsers() {
        List<UserDTO> users = userService.getAllUsers();
        return ResponseEntity.ok().body(users);
    }

    @PostMapping
    public ResponseEntity<ApiResponse<UserDTO>> createUser(@Valid @RequestBody CreateUserDTO request) {
        UserDTO user = userService.createUser(request);
        return ResponseEntity.ok().body(ApiResponse.of(ApiInfo.USER_CREATED, user));
    }

    @DeleteMapping("/{userUuid}")
    public ResponseEntity<Info> deleteUser(@PathVariable UUID userUuid) {
        userService.deleteUser(userUuid);
        return ResponseEntity.ok().body(ApiResponse.of(ApiInfo.USER_DELETED));
    }

    @PostMapping("/{userUuid}/reset-password")
    public ResponseEntity<Info> resetPassword(@PathVariable UUID userUuid) {
        userService.resetPassword(userUuid);
        return ResponseEntity.ok().body(ApiResponse.of(ApiInfo.USER_PASSWORD_RESET));
    }

    //todo change to get
    @PostMapping("/search")
    public ResponseEntity<List<UserDTO>> searchUsers(@RequestParam(required = false) String email,
                                                     @RequestParam(required = false) String username) {
        List<UserDTO> users = userService.searchUsers(email, username);
        return ResponseEntity.ok().body(users);
    }

    @PostMapping("/{userUuid}/update")
    public ResponseEntity<ApiResponse<UserDTO>> updateUser(@PathVariable UUID userUuid, @Valid @RequestBody UpdateUserDTO request) {
        UserDTO updatedUser = userService.updateUser(userUuid, request);
        return ResponseEntity.ok().body(ApiResponse.of(ApiInfo.USER_UPDATED, updatedUser));
    }

}
