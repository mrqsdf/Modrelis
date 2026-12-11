package fr.mrqsdf.modrelisbackend.service;

import fr.mrqsdf.modrelisbackend.dto.info.ApiInfo;
import fr.mrqsdf.modrelisbackend.dto.user.CreateUserDTO;
import fr.mrqsdf.modrelisbackend.dto.user.UpdateUserDTO;
import fr.mrqsdf.modrelisbackend.dto.user.UserDTO;
import fr.mrqsdf.modrelisbackend.entity.User;
import fr.mrqsdf.modrelisbackend.exception.ApiException;
import fr.mrqsdf.modrelisbackend.repository.UserRepository;
import jakarta.validation.Valid;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Locale;
import java.util.UUID;

@Service
public class UserService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public UserService(UserRepository userRepository, PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    public List<UserDTO> getAllUsers() {
        List<User> users = userRepository.findAll();
        return users.stream()
                .map(this::toDTO)
                .toList();
    }

    public UserDTO createUser(@Valid CreateUserDTO request) {
        if (request.password().getBytes(StandardCharsets.UTF_8).length > 72) {
            throw new ApiException(ApiInfo.INVALID_REQUEST_DATA);
        }
        User user = new User(request.username().strip(), normalizeEmail(request.email()),
                passwordEncoder.encode(request.password()));
        User savedUser = userRepository.save(user);
        return toDTO(savedUser);
    }

    public void deleteUser(UUID userUuid) {
        userRepository.deleteById(userUuid);
    }

    public void resetPassword(UUID userUuid) {
        User user = userRepository.findById(userUuid).orElseThrow(() -> new ApiException(ApiInfo.USER_NOT_FOUND));
        user.setResetPassword(true);
        userRepository.save(user);
    }

    public List<UserDTO> searchUsers(String email, String username) {
        List<User> users = userRepository.searchUsers(email, username);
        return users.stream()
                .map(this::toDTO)
                .toList();
    }

    public UserDTO updateUser(UUID userUuid, @Valid UpdateUserDTO request) {
        User user = userRepository.findById(userUuid).orElseThrow(() -> new ApiException(ApiInfo.USER_NOT_FOUND));
        user.setUsername(request.username().strip());
        user.setMail(normalizeEmail(request.email()));
        User savedUser = userRepository.save(user);
        return toDTO(savedUser);
    }

    private UserDTO toDTO(User user) {
        return new UserDTO(user.getUuid(), user.getMail(), user.getUsername(),
                user.getRole() == null ? null : user.getRole().getUuid());
    }

    private String normalizeEmail(String email) {
        return email.strip().toLowerCase(Locale.ROOT);
    }
}
